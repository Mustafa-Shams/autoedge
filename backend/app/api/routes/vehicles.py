"""Vehicle routes — extended for P46 storefront integration.

Spec 10.4: PUT /vehicles/{id} now accepts stock_quantity, description,
main_image_url, engine, horsepower, seats, drivetrain, is_published.
Manual stock edits write a stock_movements row (handled in crud_vehicle).

Decision #23: Added PUT /vehicles/{id}/images/bulk for atomic image replacement.
GET /vehicles/{id} now returns images[] in the response.

Image pipeline (docs/IMAGE_PIPELINE.md): POST /vehicles/images/upload checks, cleans and uploads one listing photo.
Every write path only accepts NEW image URLs from our Cloudinary folder; URLs already saved on the vehicle stay valid.
A NEW car must have under 100 km.
"""
import logging
from decimal import Decimal
from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.api.deps import get_db, require_module, require_role
from app.crud.crud_vehicle import (
    get_vehicle, get_vehicle_page, get_available_vehicles,
    create_vehicle, update_vehicle, delete_vehicle,
)
from app.schemas.vehicle import (
    VehicleCreate, VehicleUpdate, VehicleResponse,
    BulkImageRequest, VehicleImageResponse,
)
from app.models.vehicle import Vehicle
from app.models.vehicle_image import VehicleImage
from app.schemas.vehicle import NEW_CAR_MILEAGE_MESSAGE, new_car_mileage_ok
from app.services import vehicle_images
from app.services.vehicle_images import ImageRejected
from app.services.vin_service import ensure_legacy_vin_fixed, ensure_vin_free

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/vehicles", tags=["vehicles"])

ALL_ROLES = require_role(["manager", "sales_executive", "technician", "receptionist"])
MANAGER_SALES = require_role(["manager", "sales_executive"])
MANAGER_ONLY = require_role(["manager"])
VEHICLES_WRITE = require_module("vehicles")  # POST needs "full" access to the vehicles module


def _saved_urls(vehicle: Vehicle) -> set[str]:
    return {u for u in [vehicle.main_image_url, *(img.image_url for img in vehicle.images)] if u}


def _check_urls(urls, existing) -> None:
    try:
        vehicle_images.check_new_listing_urls(urls, existing)
    except ImageRejected as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)


@router.post("/images/upload")
async def upload_listing_photo(
    request: Request,
    file: UploadFile = File(...),
    user=Depends(MANAGER_SALES),
    _module=Depends(VEHICLES_WRITE),
):
    """Check, clean (orientation applied, metadata removed) and upload one listing photo. Returns its URL; the vehicle
    form then saves it with the other photos. 503 when Cloudinary is not configured; nothing else changes."""
    if not vehicle_images.upload_configured():
        raise HTTPException(status_code=503, detail=vehicle_images.NOT_CONFIGURED)
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > vehicle_images.MAX_BYTES + 64 * 1024:
        raise HTTPException(status_code=413, detail="This photo is larger than 10 MB. Export it smaller (for example as "
                                                    "a JPEG) and try again.")
    if not vehicle_images.allow_upload(user.user_id):
        raise HTTPException(status_code=429, detail="Too many photos uploaded in a short time. Wait a few minutes and "
                                                    "try again.")
    data = await file.read(vehicle_images.MAX_BYTES + 1)
    try:
        clean = await run_in_threadpool(vehicle_images.process_image, data)
        result = await vehicle_images.upload_to_cloudinary(clean)
    except ImageRejected as exc:
        logger.info("Listing photo refused for user %s: %s", user.user_id, exc.message)
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
    url = result.get("secure_url", "")
    if not vehicle_images.listing_url_pattern().match(url):
        logger.warning("Cloudinary returned an unexpected URL shape for user %s", user.user_id)
        raise HTTPException(status_code=502, detail="The image service returned an unexpected answer. Please try again.")
    logger.info("Listing photo uploaded by user %s: %s %sx%s, %s bytes", user.user_id, clean.content_type,
                clean.width, clean.height, len(clean.content))
    return {"url": url, "width": clean.width, "height": clean.height, "warning": clean.warning}


@router.get("/available", response_model=List[VehicleResponse])
async def list_available_vehicles(db: Session = Depends(get_db), _=Depends(ALL_ROLES)):
    return get_available_vehicles(db)


@router.get("/")
async def list_vehicles(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    status: Optional[str] = None,
    make: Optional[str] = None,
    year: Optional[int] = None,
    price_min: Optional[Decimal] = None,
    price_max: Optional[Decimal] = None,
    condition_type: Optional[str] = None,
    search: Optional[str] = Query(None, max_length=200),
    sort: Literal["vehicle_id", "make", "model", "year", "color", "condition_type",
                  "price", "stock_quantity", "status", "is_published"] = "vehicle_id",
    direction: Literal["asc", "desc"] = "asc",
    db: Session = Depends(get_db),
    _=Depends(ALL_ROLES),
):
    filter_kw = dict(status=status, make=make, year=year,
                     price_min=price_min, price_max=price_max,
                     condition_type=condition_type, search=search)
    items, total = get_vehicle_page(db, skip, limit, sort, direction, **filter_kw)
    return {
        "items": [
            VehicleResponse.model_validate(vehicle).model_copy(update={"active_reservation_count": count})
            for vehicle, count in items
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle_detail(vehicle_id: int, db: Session = Depends(get_db), _=Depends(ALL_ROLES)):
    v = get_vehicle(db, vehicle_id)
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return v


@router.post("/", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_new_vehicle(
    vehicle_in: VehicleCreate,
    db: Session = Depends(get_db),
    _=Depends(MANAGER_SALES),
):
    _check_urls([vehicle_in.main_image_url], set())
    try:
        ensure_vin_free(db, vehicle_in.vin_number)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return create_vehicle(db, vehicle_in)


@router.put("/{vehicle_id}", response_model=VehicleResponse)
async def update_vehicle_detail(
    vehicle_id: int,
    vehicle_in: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(MANAGER_SALES),
):
    current = get_vehicle(db, vehicle_id)
    if not current:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    changes = vehicle_in.model_dump(exclude_unset=True)
    # The rule holds for the saved result, so an edit that changes only one of the two fields is checked too.
    condition = changes["condition_type"] if changes.get("condition_type") is not None else current.condition_type
    mileage = changes["mileage_km"] if changes.get("mileage_km") is not None else current.mileage_km
    if not new_car_mileage_ok(condition, mileage):
        raise HTTPException(status_code=422, detail=NEW_CAR_MILEAGE_MESSAGE)
    if "main_image_url" in changes:
        _check_urls([changes["main_image_url"]], _saved_urls(current))
    try:  # VIN: an old invalid value must be corrected in this save; a new value must not belong to another car
        ensure_legacy_vin_fixed(current.vin_number, "vin_number" in changes)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    try:
        ensure_vin_free(db, changes.get("vin_number"), exclude_vehicle=vehicle_id)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    v = update_vehicle(db, vehicle_id, vehicle_in, current_user_id=current_user.user_id)
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return v


@router.delete("/{vehicle_id}", response_model=VehicleResponse)
async def delete_vehicle_by_id(
    vehicle_id: int,
    db: Session = Depends(get_db),
    _=Depends(MANAGER_ONLY),
):
    v = delete_vehicle(db, vehicle_id)
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return v


# ── Vehicle image management (spec 10.4, Decision #23) ───────────────

@router.put("/{vehicle_id}/images/bulk", response_model=VehicleResponse)
async def bulk_replace_images(
    vehicle_id: int,
    body: BulkImageRequest,
    db: Session = Depends(get_db),
    _=Depends(MANAGER_SALES),
):
    """Atomically replace all images for a vehicle.

    Sets main_image_url on the vehicle, deletes all existing VehicleImage
    rows, and inserts new ones with correct sort_order. Transactional —
    failure cannot leave the vehicle half-saved.
    """
    v = db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    _check_urls([body.main_image_url, *(img.image_url for img in body.images)], _saved_urls(v))

    # Update main_image_url on the vehicle row
    v.main_image_url = body.main_image_url

    # Delete all existing additional images
    db.query(VehicleImage).filter(VehicleImage.vehicle_id == vehicle_id).delete()

    # Insert new images with explicit sort_order
    for i, img in enumerate(body.images):
        db.add(VehicleImage(
            vehicle_id=vehicle_id,
            image_url=img.image_url,
            sort_order=img.sort_order if img.sort_order else i + 1,
            credit=img.credit,
            source_url=img.source_url,
        ))

    db.commit()
    db.refresh(v)
    return v


@router.post("/{vehicle_id}/images", status_code=status.HTTP_201_CREATED)
async def add_vehicle_image(
    vehicle_id: int,
    body: dict,
    db: Session = Depends(get_db),
    _=Depends(MANAGER_SALES),
):
    """Add an image to a vehicle. Body: {image_url, sort_order?, credit?, source_url?}"""
    v = get_vehicle(db, vehicle_id)
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if not isinstance(body.get("image_url"), str) or not body["image_url"].strip():
        raise HTTPException(status_code=422, detail="image_url is required")
    _check_urls([body["image_url"].strip()], _saved_urls(v))

    image = VehicleImage(
        vehicle_id=vehicle_id,
        image_url=body["image_url"],
        sort_order=body.get("sort_order", 0),
        credit=body.get("credit"),
        source_url=body.get("source_url"),
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return {
        "image_id": image.image_id,
        "vehicle_id": image.vehicle_id,
        "image_url": image.image_url,
        "sort_order": image.sort_order,
        "credit": image.credit,
        "source_url": image.source_url,
    }


@router.delete("/{vehicle_id}/images/{image_id}")
async def delete_vehicle_image(
    vehicle_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    _=Depends(MANAGER_SALES),
):
    """Delete a vehicle image."""
    image = db.query(VehicleImage).filter(
        VehicleImage.image_id == image_id,
        VehicleImage.vehicle_id == vehicle_id,
    ).first()
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    db.delete(image)
    db.commit()
    return {"detail": "Image deleted"}
