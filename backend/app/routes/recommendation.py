
import logging
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.dependencies.auth import get_current_user
from app.database import db
from app.services.recommendation_service import recommend_providers
from pydantic import BaseModel
from app.services.recommendation_tracking import (
    record_recommendation_event
)

router = APIRouter(
    prefix="/recommendations",
    tags=["Recommendations"],
)

logger = logging.getLogger(__name__)


class RecommendationEventRequest(BaseModel):
    impression_id: str
    provider_id: str



@router.get("/providers/{service_id}")
def get_provider_recommendations(
    service_id: str,
    user=Depends(get_current_user),
):
    # 1. Validate service ID
    if not ObjectId.is_valid(service_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid service ID",
        )

    # 2. Find the service
    service = db.services.find_one({
        "_id": ObjectId(service_id)
    })

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found",
        )

    if service.get("is_available", True) is False:
        raise HTTPException(
            status_code=409,
            detail="This service is currently unavailable",
        )

    # 3. Generate recommendations
    recommendations = recommend_providers(service_id)

    # 4. Record what was shown and in which order
    impression = {
        "service_id": service_id,
        "customer_email": user.get("email"),
        "requested_at": datetime.now(timezone.utc),
        "recommendation_type": "hybrid_rule_based_v1",
        "total_recommended": len(recommendations),
        "providers_shown": [
            {
                "provider_id": item["provider_id"],
                "position": position,
                "recommendation_score": item["recommendation_score"],
                "recommendation_type": item.get(
                    "recommendation_type",
                    "history_based",
                ),
                "score_breakdown": item.get("score_breakdown", {}),
            }
            for position, item in enumerate(
                recommendations,
                start=1,
            )
        ],
    }

    # Logging failure should not prevent recommendations
    # from being returned to the customer.
    impression_id = None
    
    try:
        res = db.recommendation_impressions.insert_one(impression)
        impression_id = str(res.inserted_id)
    except Exception:
        logger.exception(
            "Failed to record recommendation impression"
        )

    # 5. Return the API response
    return {
        "service_id": service_id,
        "service_name": service.get("name", "Service"),
        "impression_id": impression_id,
        "recommendation_type": "hybrid_rule_based_v1",
        "total_recommended": len(recommendations),
        "recommendations": recommendations,
    }



@router.post("/events/provider-click")
def track_provider_click(
    data: RecommendationEventRequest,
    user=Depends(get_current_user),
):
    # Validate IDs
    if not ObjectId.is_valid(data.impression_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid impression ID"
        )

    if not ObjectId.is_valid(data.provider_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid provider ID"
        )

    # Find impression belonging to logged-in customer
    impression = db.recommendation_impressions.find_one({
        "_id": ObjectId(data.impression_id),
        "customer_email": user["email"]
    })

    if not impression:
        raise HTTPException(
            status_code=404,
            detail="Recommendation impression not found"
        )

    # Check that provider was actually shown
    shown_provider = next(
        (
            item
            for item in impression.get("providers_shown", [])
            if item.get("provider_id") == data.provider_id
        ),
        None
    )

    if not shown_provider:
        raise HTTPException(
            status_code=400,
            detail="Provider was not part of this recommendation"
        )

    # Record click event
    try:
        event_id = record_recommendation_event(
            event_type="provider_clicked",
            impression_id=data.impression_id,
            service_id=impression["service_id"],
            provider_id=data.provider_id,
            customer_email=user["email"],
            position=shown_provider.get("position")
        )

        return {
            "message": "Provider click recorded",
            "event_id": event_id
        }

    except Exception:
        logger.exception("Provider click tracking failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to record provider click"
        )
