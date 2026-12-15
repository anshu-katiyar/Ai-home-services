
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database import ai_feedback_collection
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/ai/feedback",
    tags=["AI Feedback"]
)


class FeedbackRequest(BaseModel):
    conversation_id: str | None = None
    message: str = Field(min_length=1, max_length=10000)
    rating: str
    comment: str = Field(default="", max_length=1000)


@router.post("/")
def submit_feedback(
    payload: FeedbackRequest,
    current_user: dict = Depends(get_current_user)
):
    if payload.rating not in {"positive", "negative"}:
        raise HTTPException(
            status_code=422,
            detail="Rating must be positive or negative."
        )

    feedback = {
        "feedback_id": str(uuid4()),
        "user_email": current_user["email"],
        "conversation_id": payload.conversation_id,
        "message": payload.message,
        "rating": payload.rating,
        "comment": payload.comment.strip(),
        "created_at": datetime.now(timezone.utc),
    }

    ai_feedback_collection.insert_one(feedback)

    return {
        "success": True,
        "message": "Thank you for your feedback!"
    }
