"""CRUD operations for service jobs — extended for storefront (spec 6.2).

Service jobs may now reference customer_vehicles instead of vehicles.
The vehicle_info field shows a vehicle_label built from whichever reference is set.
"""
from datetime import date
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.service_booking import ServiceBooking
from app.services.service_booking_service import (
    cancel_booking, complete_booking_from_job, validate_assignment, ServiceBookingError,
)
from app.models.service_job import ServiceJob
from app.models.service_part import ServicePart
from app.models.vehicle import Vehicle
from app.models.customer import Customer
from app.models.customer_vehicle import CustomerVehicle
from app.models.service_type import ServiceType
from app.services.customer_events import notify_event, vehicle_label
from app.models.user import User
from app.schemas.service import ServiceJobCreate, ServiceJobUpdate, ServicePartCreate


def _enrich(job: ServiceJob, db: Session) -> ServiceJob:
    """Attach human-readable display fields.

    Per spec 6.2 / 11.5: existing Service pages show `vehicle_label`
    built from whichever of vehicle_id / customer_vehicle_id is set.
    """
    # Build vehicle_info from vehicle_id or customer_vehicle_id
    if job.vehicle_id:
        v = db.query(Vehicle).filter(Vehicle.vehicle_id == job.vehicle_id).first()
        job.vehicle_info = f"{v.year} {v.make} {v.model}" if v else None
    elif job.customer_vehicle_id:
        cv = db.query(CustomerVehicle).filter(
            CustomerVehicle.cv_id == job.customer_vehicle_id
        ).first()
        if cv:
            job.vehicle_info = f"{cv.year} {cv.make} {cv.model}"
            if cv.plate_number:
                job.vehicle_info += f" ({cv.plate_number})"
        else:
            job.vehicle_info = None
    else:
        job.vehicle_info = None

    c = db.query(Customer).filter(Customer.customer_id == job.customer_id).first()
    job.customer_name = c.full_name if c else None
    if job.technician_id:
        t = db.query(User).filter(User.user_id == job.technician_id).first()
        job.technician_name = t.full_name if t else None
    else:
        job.technician_name = None
    return job


def get_service_job(db: Session, job_id: int) -> Optional[ServiceJob]:
    job = db.query(ServiceJob).filter(ServiceJob.job_id == job_id).first()
    if job:
        _enrich(job, db)
    return job


def get_service_jobs(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    status: Optional[str] = None,
    technician_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> List[ServiceJob]:
    q = db.query(ServiceJob)
    if status:
        q = q.filter(ServiceJob.status == status)
    if technician_id:
        q = q.filter(ServiceJob.technician_id == technician_id)
    if date_from:
        q = q.filter(ServiceJob.job_date >= date_from)
    if date_to:
        q = q.filter(ServiceJob.job_date <= date_to)
    jobs = q.order_by(ServiceJob.created_at.desc()).offset(skip).limit(limit).all()
    for job in jobs:
        _enrich(job, db)
    return jobs


def create_service_job(db: Session, obj_in: ServiceJobCreate) -> ServiceJob:
    job = ServiceJob(**obj_in.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    _enrich(job, db)
    return job


def update_service_job(db: Session, job_id: int, obj_in: ServiceJobUpdate) -> Optional[ServiceJob]:
    # Customer cancellation also locks the booking before touching the job.
    booking = db.query(ServiceBooking).filter_by(service_job_id=job_id).with_for_update().one_or_none()
    job = db.query(ServiceJob).filter_by(job_id=job_id).with_for_update().first()
    if not job:
        return None
    data = obj_in.model_dump(exclude_unset=True)
    if booking:
        target = data.get("status", job.status)
        if booking.status in ("Cancelled", "Completed", "No-Show") and target != booking.status:
            raise ServiceBookingError("This appointment is already closed", 409)
        if booking.status == "In Progress" and target not in ("In Progress", "Completed"):
            raise ServiceBookingError("Work in progress can only be completed", 409)
        if data.get("job_date", booking.booking_date) != booking.booking_date:
            raise ServiceBookingError("This job uses the customer's booked appointment date", 409)
        if "technician_id" in data and data["technician_id"] != booking.technician_id:
            if booking.status not in ("Confirmed", "In Progress"):
                raise ServiceBookingError("This appointment is already closed", 409)
            validate_assignment(db, booking, data["technician_id"])
            booking.technician_id = data["technician_id"]
        if target == "Cancelled" and booking.status != "Cancelled":
            cancel_booking(db, booking.customer_id, booking.booking_id)
        elif target == "In Progress":
            if booking.status != target:
                car = db.get(CustomerVehicle, booking.cv_id)
                service = db.get(ServiceType, booking.service_type_id)
                notify_event(db, "service_in_progress", booking.customer_id, service=service.name if service else "service",
                             vehicle=vehicle_label(car))
            booking.status = target
        elif target == "Completed":
            complete_booking_from_job(db, job_id)
        elif target not in ("Pending", "Cancelled"):
            raise ServiceBookingError("Unknown workshop status", 422)
    for field, value in data.items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    _enrich(job, db)
    return job


def add_part(db: Session, job_id: int, obj_in: ServicePartCreate) -> ServicePart:
    part = ServicePart(job_id=job_id, **obj_in.model_dump())
    db.add(part)
    db.commit()
    db.refresh(part)
    return part


def get_parts(db: Session, job_id: int) -> List[ServicePart]:
    return db.query(ServicePart).filter(ServicePart.job_id == job_id).all()


def delete_part(db: Session, job_id: int, part_id: int) -> Optional[ServicePart]:
    part = db.query(ServicePart).filter(
        ServicePart.part_id == part_id,
        ServicePart.job_id == job_id,
    ).first()
    if not part:
        return None
    db.delete(part)
    db.commit()
    return part
