
from app.database import db
from bson import ObjectId
from datetime import datetime, timezone


def serialize_object_ids(document):
    """Convert MongoDB ObjectId values into JSON-safe strings."""
    for key, value in document.items():
        if isinstance(value, ObjectId):
            document[key] = str(value)

    return document


def create_booking(data):
    # Set default booking status and creation timestamp.
    data.setdefault("status", "Pending")
    data.setdefault("created_at", datetime.now(timezone.utc))

    result = db.bookings.insert_one(data)
    return str(result.inserted_id)


def get_all_bookings():
    bookings = list(
        db.bookings.find().sort("created_at", -1)
    )

    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))
        serialize_object_ids(booking)

    return bookings


def get_bookings_by_email(email):
    bookings = list(
        db.bookings.find({
            "customer_email": email
        }).sort("created_at", -1)
    )

    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))
        serialize_object_ids(booking)

        # Fetch service details.
        service_id = booking.get("service_id")

        if service_id and ObjectId.is_valid(str(service_id)):
            service = db.services.find_one({
                "_id": ObjectId(str(service_id))
            })

            if service:
                service["id"] = str(service.pop("_id"))
                serialize_object_ids(service)

                booking["service"] = service
                booking["service_name"] = service.get(
                    "name", "Home Service"
                )
                booking["amount"] = booking.get(
                    "amount", service.get("price")
                )
            else:
                booking["service"] = None
        else:
            booking["service"] = None

        # Preserve provider information already stored on the booking.
        booking["provider_name"] = booking.get("provider_name")
        booking["provider_email"] = booking.get("provider_email")
        booking["provider_id"] = (
            str(booking["provider_id"])
            if booking.get("provider_id") is not None
            else None
        )

        # Provide a consistent status value.
        booking["status"] = booking.get("status", "Pending")

    return bookings



def cancel_booking(booking_id, customer_email):
    if not ObjectId.is_valid(booking_id):
        return 0

    result = db.bookings.update_one(
        {
            "_id": ObjectId(booking_id),
            "customer_email": customer_email,
            "status": {
                "$nin": [
                    "Completed",
                    "Cancelled",
                    "Rejected"
                ]
            }
        },
        {
            "$set": {
                "status": "Cancelled",
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.modified_count == 1:
        try:
            booking = db.bookings.find_one({
                "_id": ObjectId(booking_id)
            })

            if booking:
                impression_id = booking.get(
                    "recommendation_impression_id"
                )

                if impression_id:
                    from app.services.recommendation_tracking import (
                        record_recommendation_event
                    )

                    record_recommendation_event(
                        event_type="booking_cancelled",
                        impression_id=str(impression_id),
                        service_id=str(booking.get("service_id")),
                        provider_id=str(booking.get("provider_id")),
                        customer_email=customer_email,
                        booking_id=str(booking["_id"])
                    )

        except Exception:
            import logging
            logging.getLogger(__name__).exception(
                "RECOMMENDATION CANCELLATION TRACKING ERROR"
            )

    return result.modified_count
