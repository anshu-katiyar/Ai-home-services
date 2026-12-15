from app.database import db
from bson import ObjectId


def recommend_providers(service_id: str):
    # Validate service ID
    if not ObjectId.is_valid(service_id):
        return []

    # Find service
    service = db.services.find_one({
        "_id": ObjectId(service_id)
    })

    if not service or service.get("is_available", True) is False:
        return []

    service_name = service.get("name", "").strip().lower()
    service_category = service.get("category", "").strip().lower()

    # Only approved, available and completed-profile providers
    providers = list(
        db.users.find({
            "role": "provider",
            "verification_status": "approved",
            "is_available": True,
            "profile_completed": True
        })
    )

    recommendations = []

    for provider in providers:
        categories = [
            str(category).strip().lower()
            for category in provider.get("service_categories", [])
        ]

        skills = [
            str(skill).strip().lower()
            for skill in provider.get("skills", [])
        ]

        # Match provider with the requested service
        category_match = (
            service_category in categories
            or service_name in skills
            or any(
                skill and skill in service_name
                for skill in skills
            )
        )

        if not category_match:
            continue

        email = provider.get("email")

        if not email:
            continue

        # Fetch bookings for this service and provider
        bookings = list(
            db.bookings.find({
                "service_id": service_id,
                "provider_email": email
            })
        )

        completed = [
            booking
            for booking in bookings
            if booking.get("status") == "Completed"
        ]

        cancelled = sum(
            1
            for booking in bookings
            if booking.get("status") in ["Cancelled", "Rejected"]
        )

        provider_id = str(provider["_id"])

        # Fetch provider reviews
        reviews = list(
            db.reviews.find({
                "provider_id": provider_id
            })
        )

        valid_ratings = []

        for review in reviews:
            matching_booking = next(
                (
                    booking
                    for booking in completed
                    if str(booking.get("_id"))
                    == str(review.get("booking_id"))
                ),
                None
            )

            # Only use reviews linked to a completed booking
            # made by the same customer
            if (
                matching_booking
                and review.get("customer_email")
                == matching_booking.get("customer_email")
                and isinstance(review.get("rating"), (int, float))
                and not isinstance(review.get("rating"), bool)
                and 1 <= review["rating"] <= 5
            ):
                valid_ratings.append(review["rating"])

        average_rating = (
            sum(valid_ratings) / len(valid_ratings)
            if valid_ratings else 0
        )

        total_bookings = len(bookings)
        cancellation_rate = (
            cancelled / total_bookings
            if total_bookings else 0
        )

        # Recommendation score
        rating_score = (average_rating / 5) * 70
        experience_score = min(len(completed) / 10, 1) * 30
        penalty = cancellation_rate * 20

        score = round(
            max(
                0,
                min(
                    100,
                    rating_score + experience_score - penalty
                )
            ),
            2
        )

        recommendations.append({
            "provider_id": provider_id,
            "provider_name": provider.get(
                "full_name", "Provider"
            ),
            "matched_category": service.get("category", ""),
            "completed_bookings": len(completed),
            "verified_reviews_used": len(valid_ratings),
            "average_rating": round(average_rating, 2),
            "recommendation_score": score,
            "recommendation_type": (
                "history_based"
                if completed
                else "new_provider_fallback"
            )
        })

    # Highest-scoring provider first
    recommendations.sort(
        key=lambda item: item["recommendation_score"],
        reverse=True
    )

    return recommendations