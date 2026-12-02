from datetime import date
from typing import List, Optional
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.models.test_drive import TestDrive
from app.models.customer import Customer
from app.models.vehicle import Vehicle
from app.models.user import User
from app.services.deal_service import interest_id
from app.services.customer_events import notify_event, vehicle_label
from app.schemas.test_drive import TestDriveCreate, TestDriveUpdate
from app.core.showroom_time import showroom_date, showroom_time
from app.services.test_drive_service import TestDriveError, validate_slot


def _enrich(td: TestDrive, db: Session) -> TestDrive:
    """Attach human-readable display fields."""
    c = db.query(Customer).filter(Customer.customer_id == td.customer_id).first()
    v = db.query(Vehicle).filter(Vehicle.vehicle_id == td.vehicle_id).first()
    td.customer_name = c.full_name if c else None
    td.vehicle_info = f"{v.year} {v.make} {v.model}" if v else None
    if td.assigned_to:
        u = db.query(User).filter(User.user_id == td.assigned_to).first()
        td.assigned_staff_name = u.full_name if u else None
    else:
        td.assigned_staff_name = None
    return td


def get_test_drive(db: Session, test_drive_id: int) -> Optional[TestDrive]:
    td = db.query(TestDrive).filter(TestDrive.test_drive_id == test_drive_id).first()
    if td:
        _enrich(td, db)
    return td


def get_test_drives(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    status: Optional[str] = None,
    lead_status: Optional[str] = None,
    assigned_to: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> List[TestDrive]:
    q = db.query(TestDrive)
    if status:
        q = q.filter(TestDrive.status == status)
    if lead_status:
        q = q.filter(TestDrive.lead_status == lead_status)
    if assigned_to:
        q = q.filter(TestDrive.assigned_to == assigned_to)
    if date_from:
        q = q.filter(TestDrive.scheduled_date >= date_from)
    if date_to:
        q = q.filter(TestDrive.scheduled_date <= date_to)
    tds = q.order_by(TestDrive.scheduled_date.desc()).offset(skip).limit(limit).all()
    for td in tds:
        _enrich(td, db)
    return tds


def create_test_drive(db: Session, obj_in: TestDriveCreate) -> TestDrive:
    td = TestDrive(**obj_in.model_dump(), deal_id=interest_id(db, obj_in.customer_id, obj_in.vehicle_id))
    db.add(td)
    db.commit()
    db.refresh(td)
    _enrich(td, db)
    return td


def update_test_drive(db: Session, test_drive_id: int, obj_in: TestDriveUpdate) -> Optional[TestDrive]:
    td = db.query(TestDrive).filter(TestDrive.test_drive_id == test_drive_id).first()
    if not td:
        return None
    data = obj_in.model_dump(exclude_unset=True)
    if data.get("scheduled_time", td.scheduled_time) is None:
        data.pop("scheduled_time", None)  # a time is moved, never cleared
    before = (td.status, td.scheduled_date, td.scheduled_time)
    for field, value in data.items():
        setattr(td, field, value)
    if "scheduled_time" in data and data["scheduled_time"] != before[2] and td.status in ("Requested", "Scheduled"):
        # A new time is checked like an online booking (showroom hours, Mon-Sat, not in the past) and must be free.
        validate_slot(td.scheduled_date, td.scheduled_time)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise TestDriveError("That time is already booked for this car. Choose another time.", 409)
    _notify_staff_change(db, td, before)
    db.commit()
    db.refresh(td)
    _enrich(td, db)
    return td


def _when(td):
    return (showroom_date(td.scheduled_date) if td.scheduled_date else "the booked day",
            showroom_time(td.scheduled_time) if td.scheduled_time else "a time to be confirmed")


def _notify_staff_change(db: Session, td: TestDrive, before) -> None:
    """Customer hears about a staff edit: completed, missed, cancelled, or moved to another date or time."""
    status, date, time = before
    vehicle = vehicle_label(db.get(Vehicle, td.vehicle_id))
    day, hour = _when(td)
    if td.status != status and td.status in STAFF_EVENTS:
        notify_event(db, STAFF_EVENTS[td.status], td.customer_id, vehicle=vehicle, date=day, time=hour)
    elif td.status == "Scheduled" and (td.scheduled_date, td.scheduled_time) != (date, time):
        notify_event(db, "test_drive_rescheduled", td.customer_id, vehicle=vehicle, date=day, time=hour)


STAFF_EVENTS = {"Completed": "test_drive_completed", "No-Show": "test_drive_missed", "Cancelled": "test_drive_cancelled"}


def delete_test_drive(db: Session, test_drive_id: int) -> Optional[TestDrive]:
    td = db.query(TestDrive).filter(TestDrive.test_drive_id == test_drive_id).first()
    if not td:
        return None
    if td.status in ("Requested", "Scheduled"):
        notify_event(db, "test_drive_cancelled", td.customer_id, vehicle=vehicle_label(db.get(Vehicle, td.vehicle_id)),
                     date=_when(td)[0])
    db.delete(td)
    db.commit()
    return td
