
import csv
from pathlib import Path

from bson import ObjectId

from app.database import db


OUTPUT_FILE = Path("recommendation_training_data_v2.csv")


def prepare_recommendation_training_data():

    impressions = list(
        db.recommendation_impressions.find({})
    )

    events = list(
        db.recommendation_events.find({
            "event_type": "booking_created"
        })
    )

    bookings = list(db.bookings.find({}))

    # Index bookings by ID
    bookings_by_id = {
        str(booking["_id"]): booking
        for booking in bookings
    }

    # Index booking events by impression and provider
    conversions = {}

    for event in events:
        key = (
            event.get("impression_id"),
            event.get("provider_id")
        )

        conversions.setdefault(key, []).append(event)

    training_rows = []
    unresolved_impressions = 0
    resolved_impressions = 0

    for impression in impressions:

        impression_id = str(impression["_id"])
        service_id = str(impression.get("service_id", ""))

        providers = impression.get("providers_shown", [])

        if not providers:
            continue

        selected_provider_id = None
        selected_booking = None

        # Find a booking created from this impression
        for provider in providers:

            provider_id = str(provider.get("provider_id", ""))

            matching_events = conversions.get(
                (impression_id, provider_id),
                []
            )

            for event in matching_events:

                booking_id = event.get("booking_id")

                booking = bookings_by_id.get(
                    str(booking_id)
                )

                if booking:
                    selected_provider_id = provider_id
                    selected_booking = booking
                    break

            if selected_booking:
                break

        # Do not invent negative labels when no provider was selected
        if not selected_provider_id:
            unresolved_impressions += 1
            continue

        resolved_impressions += 1

        booking_status = str(
            selected_booking.get("status", "")
        ).strip().lower()

        for provider in providers:

            provider_id = str(provider.get("provider_id", ""))

            is_selected = (
                provider_id == selected_provider_id
            )

            # A non-selected candidate is negative only
            # within an impression that produced a selection.
            label = 1 if is_selected else 0

            training_rows.append({
                "impression_id": impression_id,
                "service_id": service_id,
                "provider_id": provider_id,
                "position": provider.get("position", 0),
                "recommendation_score": provider.get(
                    "recommendation_score", 0
                ),
                "recommendation_type": provider.get(
                    "recommendation_type", "unknown"
                ),
                "label_booked": label,
                "booking_status": (
                    booking_status if is_selected else ""
                ),
                "booking_completed": (
                    1 if is_selected and booking_status == "completed"
                    else 0
                ),
                "booking_rejected": (
                    1 if is_selected and booking_status == "rejected"
                    else 0
                ),
                "booking_cancelled": (
                    1 if is_selected and booking_status in {
                        "cancelled", "canceled"
                    }
                    else 0
                )
            })

    if training_rows:

        fieldnames = list(training_rows[0].keys())

        with OUTPUT_FILE.open(
            "w",
            newline="",
            encoding="utf-8"
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=fieldnames
            )

            writer.writeheader()
            writer.writerows(training_rows)

        print("Dataset saved:", OUTPUT_FILE.resolve())

    else:
        print("No resolved recommendation data available yet.")

    print("--------------------------------")
    print("Total impressions:", len(impressions))
    print("Resolved impressions:", resolved_impressions)
    print("Unresolved impressions:", unresolved_impressions)
    print("Training rows:", len(training_rows))

    if training_rows:
        print(
            "Positive labels:",
            sum(row["label_booked"] == 1 for row in training_rows)
        )

        print(
            "Negative labels:",
            sum(row["label_booked"] == 0 for row in training_rows)
        )

    print("--------------------------------")


if __name__ == "__main__":
    prepare_recommendation_training_data()
