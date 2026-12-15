
import os
import secrets
import hashlib
import logging

logger = logging.getLogger(__name__)

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database import db
from app.dependencies.auth import get_current_user
from app.services.notification_service import create_notification


router = APIRouter(
    prefix="/provider",
    tags=["Provider"]
)

OTP_DEV_MODE = (
    os.getenv("OTP_DEV_MODE", "false").lower() == "true"
)

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5


# --------------------------------------------------
# PROVIDER AUTHENTICATION
# --------------------------------------------------

def require_provider(current_user):
    if current_user.get("role") != "provider":
        raise HTTPException(
            status_code=403,
            detail="Only providers can perform this action"
        )


# --------------------------------------------------
# GET PROVIDER BOOKING
# --------------------------------------------------

def get_provider_booking(booking_id: str, current_user):

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID"
        )

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id),
        "provider_email": current_user["email"]
    })

    if booking is None:
        raise HTTPException(
            status_code=404,
            detail="Booking not found or not assigned to you"
        )

    return booking


# --------------------------------------------------
# CUSTOMER NOTIFICATION
# --------------------------------------------------

def notify_customer(booking, new_status):

    customer_email = booking.get("customer_email")

    if not customer_email:
        return

    messages = {
        "Accepted": "Your booking has been accepted by the service provider.",
        "Rejected": "Your booking has been rejected by the service provider.",
        "On The Way": "Your service provider is on the way.",
        "In Progress": "Your service has started after OTP verification.",
        "Completed": "Your service booking has been completed."
    }

    try:
        create_notification(
            receiver_email=customer_email,
            title=f"Booking {new_status}",
            message=messages.get(
                new_status,
                f"Your booking status is now {new_status}."
            ),
            notification_type="booking"
        )
    except Exception:
        pass


# --------------------------------------------------
# UPDATE BOOKING STATUS
# --------------------------------------------------

def update_booking_status(
    booking_id,
    current_user,
    allowed_statuses,
    new_status
):

    require_provider(current_user)

    booking = get_provider_booking(
        booking_id,
        current_user
    )

    current_status = booking.get("status", "Pending")

    if current_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change status from {current_status}"
        )

    result = db.bookings.update_one(
        {
            "_id": booking["_id"],
            "provider_email": current_user["email"],
            "status": current_status
        },
        {
            "$set": {
                "status": new_status,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Booking status changed. Please refresh and try again."
        )   
        # Track recommendation booking outcomes
    outcome_events = {
        "Completed": "booking_completed",
        "Rejected": "booking_rejected",
        "Cancelled": "booking_cancelled",
    }

    event_type = outcome_events.get(new_status)

    impression_id = booking.get(
        "recommendation_impression_id"
    )

    if event_type and impression_id:
        try:
            from app.services.recommendation_tracking import (
                record_recommendation_event
            )

            record_recommendation_event(
                event_type=event_type,
                impression_id=impression_id,
                service_id=str(booking.get("service_id")),
                provider_id=str(booking.get("provider_id")),
                customer_email=booking.get("customer_email"),
                booking_id=str(booking["_id"])
            )

        except Exception:
            logger.exception(
                "RECOMMENDATION OUTCOME TRACKING ERROR"
            )
    
    # Track recommendation booking outcomes
    outcome_events = {
        "Completed": "booking_completed",
        "Rejected": "booking_rejected",
    }

    event_type = outcome_events.get(new_status)

    impression_id = booking.get(
        "recommendation_impression_id"
    )

    if event_type and impression_id:
        try:
            from app.services.recommendation_tracking import (
                record_recommendation_event
            )

            record_recommendation_event(
                event_type=event_type,
                impression_id=str(impression_id),
                service_id=str(booking.get("service_id")),
                provider_id=str(booking.get("provider_id")),
                customer_email=booking.get("customer_email"),
                booking_id=str(booking["_id"])
            )

            logger.info(
                "Recommendation outcome recorded: %s",
                event_type
            )

        except Exception:
            logger.exception(
                "RECOMMENDATION OUTCOME TRACKING ERROR"
            )

    notify_customer(booking, new_status)

    return {
        "message": f"Booking status updated to {new_status}",
        "status": new_status
    }




# --------------------------------------------------
# GET PROVIDER BOOKINGS
# --------------------------------------------------

@router.get("/bookings")
def provider_bookings(
    current_user=Depends(get_current_user)
):
    require_provider(current_user)

    email = current_user["email"]

    bookings = list(
        db.bookings.find({
            "$or": [
                {"provider_email": email},
                {
                    "status": "Pending",
                    "assignment_status": "Broadcast",
                    "provider_offers": {
                        "$elemMatch": {
                            "provider_email": email,
                            "response": "Pending"
                        }
                    }
                }
            ]
        }).sort("created_at", -1)
    )

    data = []

    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))

        for key, value in booking.items():
            if isinstance(value, ObjectId):
                booking[key] = str(value)
                
                # Never expose customer start OTP to provider
                for key in (
                    "start_otp_display",
                    "start_otp_hash",
                    "start_otp_expires_at",
                    "start_otp_attempts",
                    "start_otp_verified"
                ):
                    booking.pop(key, None)

        data.append(booking)

    return data


# --------------------------------------------------
# ACCEPT BOOKING
# --------------------------------------------------

@router.put("/accept/{booking_id}")
def accept_booking(
    booking_id: str,
    current_user=Depends(get_current_user)
):
    require_provider(current_user)

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID"
        )

    email = current_user["email"]

    provider = db.users.find_one({
        "email": email,
        "role": "provider",
        "verification_status": "approved",
        "is_available": True,
        "profile_completed": True
    })

    if not provider:
        raise HTTPException(
            status_code=403,
            detail="Provider is not eligible"
        )

    # Generate OTP when provider accepts the booking
    otp = f"{secrets.randbelow(1000000):06d}"

    otp_hash = hashlib.sha256(
        otp.encode("utf-8")
    ).hexdigest()

    now = datetime.now(timezone.utc)

    result = db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "status": "Pending",
            "assignment_status": "Broadcast",
            "provider_id": None,
            "provider_offers": {
                "$elemMatch": {
                    "provider_email": email,
                    "response": "Pending"
                }
            }
        },
        {
            "$set": {
                "provider_id": str(provider["_id"]),
                "provider_email": email,
                "provider_name": provider.get(
                    "full_name", "HomeAI Provider"
                ),
                "status": "Accepted",
                "assignment_status": "Assigned",
                "provider_offers.$.response": "Accepted",
                "provider_offers.$.responded_at": now,
                "start_otp_hash": otp_hash,
                "start_otp_display": otp,
                "start_otp_expires_at": (
                    now + timedelta(hours=24)
                ),
                "start_otp_attempts": 0,
                "start_otp_verified": False,
                "updated_at": now
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Booking already accepted or no longer available"
        )

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id)
    })

    notify_customer(booking, "Accepted")

    return {
        "message": "Booking accepted and start-service OTP generated.",
        "booking_id": booking_id,
        "status": "Accepted"
    }

# --------------------------------------------------
# REJECT BOOKING
# --------------------------------------------------

@router.put("/reject/{booking_id}")
def reject_booking(
    booking_id: str,
    current_user=Depends(get_current_user)
):
    require_provider(current_user)

    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID"
        )

    email = current_user["email"]

    result = db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "status": "Pending",
            "assignment_status": "Broadcast",
            "provider_id": None,
            "provider_offers": {
                "$elemMatch": {
                    "provider_email": email,
                    "response": "Pending"
                }
            }
        },
        {
            "$set": {
                "provider_offers.$.response": "Rejected",
                "provider_offers.$.responded_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Booking offer not available"
        )

    return {
        "message": "Booking offer rejected successfully",
        "booking_id": booking_id,
        "response": "Rejected"
    }


# --------------------------------------------------
# PROVIDER ON THE WAY
# --------------------------------------------------

@router.put("/on-the-way/{booking_id}")
def on_the_way_booking(
    booking_id: str,
    current_user=Depends(get_current_user)
):

    return update_booking_status(
        booking_id,
        current_user,
        ["Accepted"],
        "On The Way"
    )


# --------------------------------------------------
# GENERATE START SERVICE OTP
# --------------------------------------------------

@router.post("/start-otp/{booking_id}")
def generate_start_otp(
    booking_id: str,
    current_user=Depends(get_current_user)
):
    require_provider(current_user)

    raise HTTPException(
        status_code=410,
        detail="OTP is generated automatically when the booking is accepted."
    )

    # Find customer account
    customer = db.users.find_one({
        "email": booking.get("customer_email")
    })

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer account not found"
        )

    # In production, mobile number is required.
    # In development mode, OTP can be tested without SMS.
    if not customer.get("mobile_number") and not OTP_DEV_MODE:
        raise HTTPException(
            status_code=400,
            detail="Customer mobile number is missing"
        )

    # Generate six-digit OTP
    otp = f"{secrets.randbelow(1000000):06d}"

    otp_hash = hashlib.sha256(
        otp.encode("utf-8")
    ).hexdigest()

    now = datetime.now(timezone.utc)

    result = db.bookings.update_one(
        {
            "_id": booking["_id"],
            "provider_email": current_user["email"],
            "status": "On The Way"
        },
        {
            "$set": {
                "start_otp_hash": otp_hash,
                "start_otp_expires_at": (
                    now + timedelta(minutes=OTP_EXPIRY_MINUTES)
                ),
                "start_otp_attempts": 0,
                "start_otp_verified": False
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Unable to generate OTP. Refresh and try again."
        )

    response = {
        "message": "Start-service OTP generated.",
        "expires_in_minutes": OTP_EXPIRY_MINUTES
    }

    # Only for local development testing
    if OTP_DEV_MODE:
        response["development_otp"] = otp

    return response


# --------------------------------------------------
# VERIFY START SERVICE OTP
# --------------------------------------------------

@router.post("/verify-start-otp/{booking_id}")
def verify_start_otp(
    booking_id: str,
    payload: dict,
    current_user=Depends(get_current_user)
):

    require_provider(current_user)

    booking = get_provider_booking(
        booking_id,
        current_user
    )

    if booking.get("status") != "On The Way":
        raise HTTPException(
            status_code=400,
            detail="Booking is not waiting for start verification"
        )

    if booking.get("start_otp_verified"):
        raise HTTPException(
            status_code=400,
            detail="OTP has already been verified"
        )

    # Check OTP expiry
    expires_at = booking.get("start_otp_expires_at")

    if not expires_at:
        raise HTTPException(
            status_code=400,
            detail="OTP expiry time not found. Generate a new OTP."
        )

    # MongoDB may return a naive datetime.
    # Stored UTC time is interpreted as UTC.
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if expires_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="OTP expired. Generate a new OTP."
        )

    # Check maximum attempts
    attempts = booking.get("start_otp_attempts", 0)

    if attempts >= OTP_MAX_ATTEMPTS:
        raise HTTPException(
            status_code=429,
            detail="Too many incorrect attempts. Generate a new OTP."
        )

    # Validate supplied OTP
    supplied_otp = str(
        payload.get("otp", "")
    ).strip()

    if len(supplied_otp) != 6 or not supplied_otp.isdigit():
        raise HTTPException(
            status_code=400,
            detail="Enter a valid 6-digit OTP"
        )

    supplied_hash = hashlib.sha256(
        supplied_otp.encode("utf-8")
    ).hexdigest()

    # Compare OTP hash
    if not secrets.compare_digest(
        supplied_hash,
        booking.get("start_otp_hash", "")
    ):

        db.bookings.update_one(
            {
                "_id": booking["_id"],
                "status": "On The Way"
            },
            {
                "$inc": {
                    "start_otp_attempts": 1
                }
            }
        )

        raise HTTPException(
            status_code=400,
            detail="Incorrect OTP"
        )

    # Update booking after successful verification
    result = db.bookings.update_one(
        {
            "_id": booking["_id"],
            "provider_email": current_user["email"],
            "status": "On The Way",
            "start_otp_hash": supplied_hash,
            "start_otp_verified": False
        },
        {
            "$set": {
                "status": "In Progress",
                "start_otp_verified": True,
                "service_started_at": datetime.now(timezone.utc)
            },
            "$unset": {
    "start_otp_hash": "",
    "start_otp_expires_at": "",
    "start_otp_display": ""
}
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Booking changed. Refresh and try again."
        )

    notify_customer(
        booking,
        "In Progress"
    )

    return {
        "message": "OTP verified. Service can now start.",
        "status": "In Progress"
    }


# --------------------------------------------------
# COMPLETE BOOKING
# --------------------------------------------------

@router.put("/complete/{booking_id}")
def complete_booking(
    booking_id: str,
    current_user=Depends(get_current_user)
):

    require_provider(current_user)

    booking = get_provider_booking(
        booking_id,
        current_user
    )

    if not booking.get("start_otp_verified"):
        raise HTTPException(
            status_code=400,
            detail="Service cannot be completed without start OTP verification"
        )

    return update_booking_status(
        booking_id,
        current_user,
        ["In Progress"],
        "Completed"
    )
