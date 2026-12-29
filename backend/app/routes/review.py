import os
import logging

from google import genai
from google.genai import types

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from pydantic import BaseModel, Field
from app.database import db
from app.models.review import Review
from app.dependencies.auth import get_current_user
from app.services.review_service import (
    create_review,
    get_provider_reviews,
    get_booking_review
)
from app.services.email_service import send_booking_email
from pymongo.errors import DuplicateKeyError

router = APIRouter(
    prefix="/reviews",
    tags=["Reviews"],
)

logger = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")


class GenerateReviewRequest(BaseModel):
    booking_id: str = Field(min_length=1)
    rating: int = Field(ge=1, le=5)
    experience: str = Field(default="", max_length=500)


@router.post("/generate")
def generate_ai_review(
    payload: GenerateReviewRequest,
    user=Depends(get_current_user),
):
    # Validate booking ID
    if not ObjectId.is_valid(payload.booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID",
        )

    customer_email = user.get("email")

    if not customer_email:
        raise HTTPException(
            status_code=401,
            detail="Authenticated customer email is missing",
        )

    # Find customer's booking
    booking = db.bookings.find_one({
        "_id": ObjectId(payload.booking_id),
        "customer_email": customer_email,
    })

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found",
        )

    # Only completed bookings
    if str(booking.get("status", "")).strip().lower() != "completed":
        raise HTTPException(
            status_code=409,
            detail="Only completed bookings can generate a review",
        )

    # Prevent generating review if already reviewed
    existing_review = db.reviews.find_one({
        "booking_id": payload.booking_id,
    })

    if existing_review:
        raise HTTPException(
            status_code=409,
            detail="This booking has already been reviewed",
        )

    # Fetch actual service from database
    service_id = booking.get("service_id")

    if not service_id or not ObjectId.is_valid(str(service_id)):
        raise HTTPException(
            status_code=400,
            detail="Service information is unavailable",
        )

    service = db.services.find_one({
        "_id": ObjectId(str(service_id)),
    })

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found",
        )

    service_name = service.get("name", "Home Service")

    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI review generation is temporarily unavailable",
        )

    # Generate review
    prompt = f"""
You are writing a customer review for HomeAI.

Actual booked service: {service_name}
Customer rating: {payload.rating}/5
Customer experience notes: {payload.experience.strip()}

Instructions:
1. Write a natural, short customer review.
2. Make the review relevant to the actual booked service.
3. Respect the customer's rating.
4. Do not invent events, promises, prices, timings,
   technician behaviour, or work details.
5. If the customer has not provided experience notes,
   write only a general review reflecting the rating.
6. If notes are provided, use only the facts in those notes.
7. Use the same language as the customer's notes.
   If notes are empty, use simple English.
8. Do not add a title, quotation marks, or a rating.
9. Keep it under 100 words.
10. Return only the review text.
"""

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7,
            ),
        )

        generated_review = (response.text or "").strip()

        if not generated_review:
            raise HTTPException(
                status_code=502,
                detail="AI could not generate a review",
            )

        return {
            "review": generated_review,
            "service_name": service_name,
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("AI review generation failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to generate review. Please try again.",
        )


@router.post("/")
async def add_review(
    review: Review,
    user=Depends(get_current_user),
):
    # 1. Validate IDs
    if not ObjectId.is_valid(review.booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID",
        )

    if not ObjectId.is_valid(review.provider_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid provider ID",
        )

    customer_email = user.get("email")

    if not customer_email:
        raise HTTPException(
            status_code=401,
            detail="Authenticated customer email is missing",
        )

    # 2. Find the booking
    booking = db.bookings.find_one({
        "_id": ObjectId(review.booking_id),
    })

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found",
        )

    # 3. Only the booking's customer can review it
    if booking.get("customer_email", "").strip().lower() != (
        customer_email.strip().lower()
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only review your own booking",
        )

    # 4. Only completed bookings can be reviewed
    if str(booking.get("status", "")).strip().lower() != "completed":
        raise HTTPException(
            status_code=409,
            detail="Only completed bookings can be reviewed",
        )

    # 5. Review must match the assigned provider
    assigned_provider_id = str(booking.get("provider_id", ""))

    if assigned_provider_id:
        provider_matches = (
            assigned_provider_id == review.provider_id
        )
    else:
        # Legacy fallback for bookings that only store provider_email
        assigned_provider_email = booking.get("provider_email", "")
        requested_provider = db.users.find_one({
            "_id": ObjectId(review.provider_id),
            "role": "provider",
        })

        provider_matches = (
            requested_provider is not None
            and assigned_provider_email
            and requested_provider.get("email", "").strip().lower()
            == assigned_provider_email.strip().lower()
        )

    if not provider_matches:
        raise HTTPException(
            status_code=403,
            detail="This provider is not assigned to the booking",
        )

    # 6. Verify provider exists
    provider = db.users.find_one({
        "_id": ObjectId(review.provider_id),
        "role": "provider",
    })

    if not provider:
        raise HTTPException(
            status_code=404,
            detail="Provider not found",
        )

    # 7. Prevent duplicate reviews for the same booking
    existing_review = db.reviews.find_one({
        "booking_id": review.booking_id,
    })

    if existing_review:
        raise HTTPException(
            status_code=409,
            detail="This booking has already been reviewed",
        )

    # 8. Save trusted booking/customer data
    data = review.model_dump()
    data["booking_id"] = review.booking_id
    data["provider_id"] = review.provider_id
    data["customer_email"] = customer_email

    try:
        review_id = create_review(data)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
        detail="This booking has already been reviewed",
    )

    # 9. Notify provider; email failure must not undo saved review
    email_sent = False
    provider_email = provider.get("email")

    if provider_email:
        subject = "New Customer Rating & Feedback - HomeAI"

        body = f"""
Hello {provider.get('full_name', 'Service Provider')},

You have received a new customer review on HomeAI.

Booking ID: {review.booking_id}
Rating: {review.rating}/5

Customer Feedback:
{review.review or 'No written feedback provided'}

Please check your HomeAI Provider Dashboard.

Regards,
HomeAI Team
"""

        try:
            await send_booking_email(
                email=provider_email,
                subject=subject,
                body=body,
            )
            email_sent = True
        except Exception:
            logger.exception(
                "Failed to send review notification email"
            )

    return {
        "message": "Review saved successfully",
        "review_id": review_id,
        "email_sent": email_sent,
    }


@router.get("/{provider_id}")
def provider_reviews(provider_id: str):
    if not ObjectId.is_valid(provider_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid provider ID",
        )

    return get_provider_reviews(provider_id)

class UpdateReviewRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    review: str = Field(default="", max_length=2000)


@router.get("/booking/{booking_id}")
def fetch_booking_review(
    booking_id: str,
    user=Depends(get_current_user),
):
    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID",
        )

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id),
        "customer_email": user.get("email"),
    })

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found",
        )

    review = get_booking_review(booking_id)

    if not review:
        raise HTTPException(
            status_code=404,
            detail="Review not found",
        )

    return review


@router.put("/booking/{booking_id}")
def edit_booking_review(
    booking_id: str,
    payload: UpdateReviewRequest,
    user=Depends(get_current_user),
):
    if not ObjectId.is_valid(booking_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid booking ID",
        )

    booking = db.bookings.find_one({
        "_id": ObjectId(booking_id),
        "customer_email": user.get("email"),
    })

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found",
        )

    if str(booking.get("status", "")).strip().lower() != "completed":
        raise HTTPException(
            status_code=409,
            detail="Only completed bookings can be reviewed",
        )

    existing_review = db.reviews.find_one({
        "booking_id": booking_id,
        "customer_email": user.get("email"),
    })

    if not existing_review:
        raise HTTPException(
            status_code=404,
            detail="Your review was not found",
        )

    db.reviews.update_one(
        {"_id": existing_review["_id"]},
        {
            "$set": {
                "rating": payload.rating,
                "review": payload.review,
            }
        },
    )

    return {
        "message": "Review updated successfully",
    }
