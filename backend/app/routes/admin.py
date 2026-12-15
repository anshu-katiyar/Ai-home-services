
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from bson import ObjectId
from datetime import datetime, timezone

from app.database import db
from app.dependencies.auth import get_current_user
from app.services.notification_service import create_notification

router = APIRouter(prefix="/admin", tags=["Admin"])


class AssignProviderRequest(BaseModel):
    provider_id: str


def require_admin(user):
    if user.get("role") not in ["admin", "owner"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admin or Owner can perform this action"
        )

def notify_user(email, title, message):
    if email:
        try:
            create_notification(email, title, message)
        except Exception:
            pass


@router.get("/bookings")
def get_all_bookings(user=Depends(get_current_user)):
    require_admin(user)

    bookings = list(db.bookings.find().sort("created_at", -1))
    data = []

    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))

        service = None
        service_id = booking.get("service_id")

        if service_id and ObjectId.is_valid(str(service_id)):
            service = db.services.find_one({
                "_id": ObjectId(str(service_id))
            })

        if service:
            service["id"] = str(service.pop("_id"))
            booking["service"] = service
            booking["service_name"] = service.get("name", "Service")
            booking["service_price"] = service.get("price")
            booking["amount"] = booking.get(
                "amount", service.get("price")
            )
        else:
            booking["service"] = None
            booking["service_name"] = "Service details unavailable"
            booking["service_price"] = None

        for key, value in booking.items():
            if isinstance(value, ObjectId):
                booking[key] = str(value)

        data.append(booking)

    return data


# ADMIN ACCEPT BOOKING
@router.put("/accept-booking/{booking_id}")
def admin_accept_booking(
    booking_id: str,
    user=Depends(get_current_user)
):
    require_admin(user)

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(400, "Invalid booking ID")

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id)
    })

    if not booking:
        raise HTTPException(404, "Booking not found")

    if booking.get("status") in ["Completed", "Cancelled", "Rejected"]:
        raise HTTPException(400, "This booking cannot be accepted")

    if not booking.get("provider_email"):
        raise HTTPException(
            400,
            "Assign a provider before accepting this booking"
        )

    db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "status": {"$nin": ["Completed", "Cancelled", "Rejected"]}
        },
        {
            "$set": {
                "status": "Accepted",
                "assignment_status": "Assigned",
                "admin_updated_at": datetime.now(timezone.utc)
            }
        }
    )

    notify_user(
        booking.get("customer_email"),
        "Booking Accepted",
        f"Your booking {booking_id} has been accepted by Admin."
    )

    notify_user(
        booking.get("provider_email"),
        "Booking Confirmed",
        f"Booking {booking_id} has been confirmed by Admin."
    )

    return {"message": "Booking accepted successfully"}


# ADMIN REJECT BOOKING
@router.put("/reject-booking/{booking_id}")
def admin_reject_booking(
    booking_id: str,
    user=Depends(get_current_user)
):
    require_admin(user)

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(400, "Invalid booking ID")

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id)
    })

    if not booking:
        raise HTTPException(404, "Booking not found")

    if booking.get("status") in ["Completed", "Cancelled"]:
        raise HTTPException(400, "This booking cannot be rejected")

    result = db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "status": {"$nin": ["Completed", "Cancelled"]}
        },
        {
            "$set": {
                "status": "Rejected",
                "assignment_status": "Rejected",
                "admin_updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.modified_count == 0:
        raise HTTPException(409, "Booking could not be rejected")

    notify_user(
        booking.get("customer_email"),
        "Booking Rejected",
        f"Your booking {booking_id} has been rejected by Admin."
    )

    notify_user(
        booking.get("provider_email"),
        "Booking Cancelled",
        f"Booking {booking_id} has been rejected by Admin."
    )

    return {"message": "Booking rejected successfully"}


# ADMIN ASSIGN / REASSIGN PROVIDER
@router.put("/assign-provider/{booking_id}")
def assign_provider(
    booking_id: str,
    data: AssignProviderRequest,
    user=Depends(get_current_user)
):
    require_admin(user)

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(400, "Invalid booking ID")

    if not ObjectId.is_valid(data.provider_id):
        raise HTTPException(400, "Invalid provider ID")

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id)
    })

    if not booking:
        raise HTTPException(404, "Booking not found")

    if booking.get("status") in ["Completed", "Cancelled", "Rejected"]:
        raise HTTPException(
            400,
            "This booking cannot be assigned or reassigned"
        )

    provider = db.users.find_one({
        "_id": ObjectId(data.provider_id),
        "role": "provider",
        "verification_status": "approved",
        "is_available": True,
        "profile_completed": True
    })

    if not provider:
        raise HTTPException(
            400,
            "Provider must be approved, available and have a completed profile"
        )

    if not provider.get("email") or not provider.get("full_name"):
        raise HTTPException(
            400,
            "Provider profile is missing required information"
        )

    old_provider_email = booking.get("provider_email")
    old_provider_name = booking.get("provider_name")

    if old_provider_email == provider["email"]:
        return {"message": "This provider is already assigned"}

    now = datetime.now(timezone.utc)

    update_data = {
        "provider_id": str(provider["_id"]),
        "provider_name": provider["full_name"],
        "provider_email": provider["email"],
        "status": "Accepted",
        "assignment_status": "Assigned",
        "admin_updated_at": now
    }

    history_entry = {
        "previous_provider_email": old_provider_email,
        "previous_provider_name": old_provider_name,
        "new_provider_email": provider["email"],
        "new_provider_name": provider["full_name"],
        "assigned_by": user.get("email"),
        "assigned_at": now
    }

    result = db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "status": {"$nin": ["Completed", "Cancelled", "Rejected"]}
        },
        {
            "$set": update_data,
            "$push": {"assignment_history": history_entry}
        }
    )

    if result.modified_count == 0:
        raise HTTPException(
            409,
            "Booking assignment failed. Please refresh and try again."
        )

    if old_provider_email:
        notify_user(
            old_provider_email,
            "Booking Reassigned",
            f"Booking {booking_id} has been reassigned to another provider."
        )

    notify_user(
        provider["email"],
        "New Booking Assigned",
        f"Admin has assigned booking {booking_id} to you."
    )

    notify_user(
        booking.get("customer_email"),
        "Provider Assigned",
        f"A provider has been assigned to your booking {booking_id}."
    )

    return {
        "message": "Provider assigned/reassigned successfully",
        "provider_id": str(provider["_id"]),
        "provider_name": provider["full_name"],
        "provider_email": provider["email"]
    }


# GET APPROVED PROVIDERS
@router.get("/providers")
def get_providers(user=Depends(get_current_user)):
    require_admin(user)

    providers = list(db.users.find({
        "role": "provider",
        "verification_status": "approved",
        "is_available": True,
        "profile_completed": True
    }))

    data = []

    for provider in providers:
        provider["id"] = str(provider.pop("_id"))
        provider.pop("password", None)

        for key, value in provider.items():
            if isinstance(value, ObjectId):
                provider[key] = str(value)

        data.append(provider)

    return data
