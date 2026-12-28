
from datetime import datetime, timezone
from bson import ObjectId

from app.database import db


VALID_EVENTS = {
    "provider_clicked",
    "provider_selected",
    "booking_created",
    "booking_completed",
    "booking_rejected",
    "booking_cancelled",
}


def record_recommendation_event(
    event_type,
    impression_id,
    service_id,
    provider_id,
    customer_email,
    position=None,
    booking_id=None
):
    # 1. Validate event type
    if event_type not in VALID_EVENTS:
        raise ValueError("Invalid recommendation event")

    if not customer_email:
        raise ValueError("Customer email is required")

    # 2. Validate IDs
    if not ObjectId.is_valid(impression_id):
        raise ValueError("Invalid impression ID")

    if not ObjectId.is_valid(service_id):
        raise ValueError("Invalid service ID")

    if not ObjectId.is_valid(provider_id):
        raise ValueError("Invalid provider ID")

    impression_id = str(impression_id)
    service_id = str(service_id)
    provider_id = str(provider_id)

    # 3. Verify original recommendation impression
    impression = db.recommendation_impressions.find_one({
        "_id": ObjectId(impression_id),
        "service_id": service_id,
        "customer_email": customer_email
    })

    if not impression:
        raise ValueError("Recommendation impression not found")

    # 4. Verify provider was actually shown
    shown_provider = next(
        (
            item
            for item in impression.get("providers_shown", [])
            if str(item.get("provider_id")) == provider_id
        ),
        None
    )

    if not shown_provider:
        raise ValueError(
            "Provider was not present in this recommendation impression"
        )

    # Use the actual displayed position
    actual_position = shown_provider.get("position")

    # 5. Validate booking for conversion event
    if event_type in {
    "booking_created",
    "booking_completed",
    "booking_rejected",
    "booking_cancelled",
}:
        if not booking_id:
            raise ValueError("Booking ID is required")

        if not ObjectId.is_valid(booking_id):
            raise ValueError("Invalid booking ID")

        booking_id = str(booking_id)

        booking = db.bookings.find_one({
            "_id": ObjectId(booking_id),
            "customer_email": customer_email,
            "provider_id": provider_id,
            "service_id": service_id
        })

        if not booking:
            raise ValueError(
                "Booking does not match recommendation event"
            )

                # Prevent duplicate events for the same booking and event type
        existing_event = db.recommendation_events.find_one({
            "event_type": event_type,
            "booking_id": booking_id
        })

        if existing_event:
            return str(existing_event["_id"])

    # 6. Save event
    event = {
        "event_type": event_type,
        "impression_id": impression_id,
        "service_id": service_id,
        "provider_id": provider_id,
        "customer_email": customer_email,
        "position": actual_position,
        "booking_id": booking_id,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.recommendation_events.insert_one(event)

    return str(result.inserted_id)
