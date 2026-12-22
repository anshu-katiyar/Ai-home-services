
import logging

from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.models.booking import Booking
from app.dependencies.auth import get_current_user
from app.database import db
from app.database import users_collection

from app.services.booking_service import (
    create_booking,
    get_bookings_by_email,
    cancel_booking
)

from app.services.recommendation_tracking import (
    record_recommendation_event
)

from app.services.provider_matching import get_eligible_providers
from app.services.notification_service import create_notification
from app.services.email_service import send_booking_email


router = APIRouter(
    prefix="/bookings",
    tags=["Bookings"]
)

logger = logging.getLogger(__name__)


@router.post("/")
async def add_booking(
    booking: Booking,
    user=Depends(get_current_user)
):
    data = booking.model_dump()
    data["customer_email"] = user["email"]
    # Validate saved address ownership and preserve address snapshot
    address_id = data.get("address_id")

    if address_id:
        customer = users_collection.find_one(
            {"email": user["email"]},
            {"addresses": 1}
        )

        saved_addresses = customer.get("addresses", []) if customer else []

        selected_address = next(
            (
                item for item in saved_addresses
                if item.get("id") == address_id
            ),
            None
        )

        if not selected_address:
            raise HTTPException(
                status_code=400,
                detail="Selected address does not belong to your account"
            )

        data["address_details"] = selected_address

        data["address"] = ", ".join(
            str(value)
            for value in [
                selected_address.get("flat_house_no"),
                selected_address.get("building_name"),
                selected_address.get("address_line"),
                selected_address.get("landmark"),
                selected_address.get("city"),
                selected_address.get("state"),
                selected_address.get("postal_code"),
            ]
            if value
        )

    # 1. Validate service ID
    service_id = data.get("service_id")

    if not ObjectId.is_valid(service_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid service ID"
        )

    service = db.services.find_one({
        "_id": ObjectId(service_id),
        "is_available": {"$ne": False}
    })

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found or unavailable"
        )

    # 2. Take price from database
    service_price = service.get("price")

    if (
        isinstance(service_price, bool)
        or not isinstance(service_price, (int, float))
        or service_price <= 0
    ):
        raise HTTPException(
            status_code=400,
            detail="Service has an invalid price"
        )

    data["amount"] = service_price
    data["payment_status"] = "Pending"
    data["payment_method"] = data.get("payment_method") or "COD"

    # Preserve recommendation selection for tracking only.
    recommended_provider_id = data.get("provider_id")

    # 3. Find all eligible providers
    eligible_providers = get_eligible_providers(service)

    if not eligible_providers:
        raise HTTPException(
            status_code=404,
            detail="No eligible providers found for this service"
        )

    # 4. Create provider offers
    data["provider_offers"] = eligible_providers
    data["provider_id"] = None
    data["provider_email"] = None
    data["provider_name"] = None
    data["status"] = "Pending"
    data["assignment_status"] = "Broadcast"

    # 5. Create booking
    booking_id = create_booking(data)

    # 6. Notify all eligible providers
    for provider in eligible_providers:
        try:
            create_notification(
                provider["provider_email"],
                "New Booking Available",
                f"You have a new service request. Booking ID: {booking_id}"
            )
        except Exception:
            logger.exception(
                "PROVIDER NOTIFICATION ERROR: %s",
                provider["provider_email"]
            )

    # 7. Track recommendation conversion, if applicable
    impression_id = data.get("recommendation_impression_id")

    if (
        impression_id
        and ObjectId.is_valid(impression_id)
        and recommended_provider_id
        and ObjectId.is_valid(str(recommended_provider_id))
    ):
        try:
            impression = db.recommendation_impressions.find_one({
                "_id": ObjectId(impression_id),
                "customer_email": user["email"],
                "service_id": service_id
            })

            if impression:
                shown_provider = next(
                    (
                        item
                        for item in impression.get("providers_shown", [])
                        if item.get("provider_id") == str(recommended_provider_id)
                    ),
                    None
                )

                if shown_provider:
                    record_recommendation_event(
                        event_type="booking_created",
                        impression_id=impression_id,
                        service_id=service_id,
                        provider_id=str(recommended_provider_id),
                        customer_email=user["email"],
                        position=shown_provider.get("position"),
                        booking_id=booking_id
                    )

        except Exception:
            logger.exception("BOOKING CONVERSION TRACKING ERROR")

    # 8. Send customer booking confirmation
    subject = "HomeAI - Booking Received"

    body = f"""
Hello,

Your booking has been received successfully.

Booking ID: {booking_id}

Service: {service.get('name', 'Home Service')}

Date: {data['booking_date']}

Time: {data['booking_time']}

Eligible providers notified: {len(eligible_providers)}

Your booking is waiting for a provider to accept it.

Payment Status: Pending

Thank you for choosing HomeAI.
"""

    try:
        await send_booking_email(
            user["email"],
            subject,
            body
        )
    except Exception:
        logger.exception("BOOKING EMAIL SENDING ERROR")

    return {
        "message": "Booking Created Successfully",
        "booking_id": booking_id,
        "status": "Pending",
        "assignment_status": "Broadcast",
        "providers_notified": len(eligible_providers)
    }


@router.get("/")
def fetch_bookings(
    user=Depends(get_current_user)
):
    return get_bookings_by_email(user["email"])


@router.put("/cancel/{booking_id}")
def cancel_booking_route(
    booking_id: str,
    user=Depends(get_current_user)
):
    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID"
        )

    existing_booking = db.bookings.find_one({
        "_id": ObjectId(booking_id),
        "customer_email": user["email"]
    })

    if not existing_booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    if existing_booking.get("status") in [
        "Completed",
        "Cancelled",
        "Rejected"
    ]:
        raise HTTPException(
            status_code=400,
            detail="This booking cannot be cancelled"
        )

    count = cancel_booking(
        booking_id,
        user["email"]
    )

    if count == 0:
        raise HTTPException(
            status_code=409,
            detail="Booking could not be cancelled"
        )

    return {
        "message": "Booking Cancelled Successfully"
    }



# --------------------------------------------------
# MASKED CALLING - CHECK CALL ELIGIBILITY
# --------------------------------------------------

@router.get("/{booking_id}/call-eligibility")
def check_call_eligibility(
    booking_id: str,
    user=Depends(get_current_user)
):
    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID"
        )

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id)
    })

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    current_email = user["email"]

    customer_email = booking.get("customer_email")
    provider_email = booking.get("provider_email")

    # Only booking customer or assigned provider can check
    if current_email not in [customer_email, provider_email]:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized for this booking"
        )

    # Calling is allowed only after provider accepts
    allowed_statuses = [
        "Accepted",
        "On The Way",
        "In Progress"
    ]

    if booking.get("status") not in allowed_statuses:
        return {
            "call_available": False,
            "reason": "Calling is not available for this booking status."
        }

    if not customer_email or not provider_email:
        return {
            "call_available": False,
            "reason": "Provider has not been assigned yet."
        }

    customer = users_collection.find_one({
        "email": customer_email
    })

    provider = users_collection.find_one({
        "email": provider_email,
        "role": "provider"
    })

    if not customer or not provider:
        return {
            "call_available": False,
            "reason": "Customer or provider account not found."
        }

    customer_verified = (
        bool(customer.get("mobile_number"))
        and customer.get("mobile_verified") is True
    )

    provider_verified = (
        bool(provider.get("mobile_number"))
        and provider.get("mobile_verified") is True
    )

    if not customer_verified or not provider_verified:
        return {
            "call_available": False,
            "reason": "Both customer and provider must verify their mobile numbers."
        }

    return {
        "call_available": True,
        "message": "Both users are verified. Masked calling can be initiated after telephony integration."
    }
