
from app.database import db
from bson import ObjectId


# Ranking configuration
RATING_WEIGHT = 40
COMPLETION_WEIGHT = 20
EXPERIENCE_WEIGHT = 15
BOOKING_WEIGHT = 10
REVIEW_COUNT_WEIGHT = 7
NEW_PROVIDER_BOOST = 8
CANCELLATION_PENALTY = 15

# Bayesian rating configuration
PRIOR_RATING = 3.5
PRIOR_REVIEW_COUNT = 5


def calculate_bayesian_rating(ratings):
    if not ratings:
        return PRIOR_RATING

    return (
        (PRIOR_REVIEW_COUNT * PRIOR_RATING + sum(ratings))
        / (PRIOR_REVIEW_COUNT + len(ratings))
    )


def recommend_providers(service_id: str):

    if not ObjectId.is_valid(service_id):
        return []

    service = db.services.find_one({
        "_id": ObjectId(service_id)
    })

    if not service or service.get("is_available", True) is False:
        return []

    service_name = str(service.get("name", "")).strip().lower()
    service_category = str(
        service.get("category", "")
    ).strip().lower()

    providers = list(db.users.find({
        "role": "provider",
        "verification_status": "approved",
        "is_available": True,
        "profile_completed": True
    }))

    recommendations = []

    for provider in providers:

        raw_categories = provider.get("service_categories") or []
        raw_skills = provider.get("skills") or []

        if isinstance(raw_categories, str):
            raw_categories = [raw_categories]

        if isinstance(raw_skills, str):
            raw_skills = [raw_skills]

        categories = [
            str(item).strip().lower()
            for item in raw_categories if item
        ]

        skills = [
            str(item).strip().lower()
            for item in raw_skills if item
        ]

        category_match = (
            service_category in categories
            or service_name in skills
            or any(skill in service_name for skill in skills if skill)
        )

        if not category_match:
            continue

        email = provider.get("email")
        if not email:
            continue

        bookings = list(db.bookings.find({
            "service_id": service_id,
            "provider_email": email
        }))

        completed = [
            booking for booking in bookings
            if str(booking.get("status", "")).strip().lower()
            == "completed"
        ]

        cancelled = sum(
            1 for booking in bookings
            if str(booking.get("status", "")).strip().lower()
            in {"cancelled", "canceled", "rejected"}
        )

        total_bookings = len(bookings)
        completed_count = len(completed)

        completion_rate = (
            completed_count / total_bookings
            if total_bookings else 0
        )

        cancellation_rate = (
            cancelled / total_bookings
            if total_bookings else 0
        )

        provider_id = str(provider["_id"])

        reviews = list(db.reviews.find({
            "provider_id": provider_id
        }))

        valid_ratings = []

        for review in reviews:

            matching_booking = next(
                (
                    booking for booking in completed
                    if str(booking.get("_id"))
                    == str(review.get("booking_id"))
                ),
                None
            )

            rating = review.get("rating")

            if (
                matching_booking
                and review.get("customer_email")
                == matching_booking.get("customer_email")
                and isinstance(rating, (int, float))
                and not isinstance(rating, bool)
                and 1 <= rating <= 5
            ):
                valid_ratings.append(float(rating))

        review_count = len(valid_ratings)

        average_rating = (
            sum(valid_ratings) / review_count
            if review_count else 0
        )

        bayesian_rating = calculate_bayesian_rating(
            valid_ratings
        )

        # No verified reviews means no rating points.
        rating_score = (
            (bayesian_rating / 5) * RATING_WEIGHT
            if review_count else 0
        )

        completion_score = (
            completion_rate * COMPLETION_WEIGHT
        )

        experience_years = provider.get("experience_years", 0)

        if (
            not isinstance(experience_years, (int, float))
            or isinstance(experience_years, bool)
        ):
            experience_years = 0

        experience_years = max(0, experience_years)

        experience_score = (
            min(experience_years / 10, 1)
            * EXPERIENCE_WEIGHT
        )

        booking_score = (
            min(completed_count / 10, 1)
            * BOOKING_WEIGHT
        )

        review_count_score = (
            min(review_count / 5, 1)
            * REVIEW_COUNT_WEIGHT
        )

        # Give a small opportunity boost only to providers
        # with no booking history and no verified reviews.
        new_provider_boost = (
            NEW_PROVIDER_BOOST
            if total_bookings == 0 and review_count == 0
            else 0
        )

        cancellation_penalty = (
            cancellation_rate * CANCELLATION_PENALTY
        )

        raw_score = (
            rating_score
            + completion_score
            + experience_score
            + booking_score
            + review_count_score
            + new_provider_boost
            - cancellation_penalty
        )

        score = round(max(0, min(100, raw_score)), 2)

        recommendations.append({
            "provider_id": provider_id,
            "provider_name": provider.get(
                "full_name", "Provider"
            ),
            "matched_category": service.get("category", ""),
            "completed_bookings": completed_count,
            "verified_reviews_used": review_count,
            "average_rating": round(average_rating, 2),
            "recommendation_score": score,
            "recommendation_type": (
                "history_based"
                if completed_count
                else "new_provider_fallback"
            ),
            "score_breakdown": {
                "rating_score": round(rating_score, 2),
                "completion_score": round(completion_score, 2),
                "experience_score": round(experience_score, 2),
                "booking_score": round(booking_score, 2),
                "review_count_score": round(review_count_score, 2),
                "new_provider_boost": new_provider_boost,
                "cancellation_penalty": round(
                    cancellation_penalty, 2
                )
            }
        })

    recommendations.sort(
        key=lambda item: item["recommendation_score"],
        reverse=True
    )

    return recommendations
