from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database import db
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/admin/providers",
    tags=["Admin - Provider Management"]
)


def require_admin(user):
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admins can manage providers"
        )


@router.get("/pending")
def get_pending_providers(
    user=Depends(get_current_user)
):
    require_admin(user)

    providers = list(
        db.users.find(
            {
                "role": "provider",
                "verification_status": "pending"
            },
            {
                "password": 0
            }
        )
    )

    result = []

    for provider in providers:
        result.append({
            "id": str(provider["_id"]),
            "full_name": provider.get("full_name", ""),
            "email": provider.get("email", ""),
            "service_categories": provider.get(
                "service_categories", []
            ),
            "skills": provider.get("skills", []),
            "experience_years": provider.get(
                "experience_years", 0
            ),
            "profile_completed": provider.get(
                "profile_completed", False
            )
        })

    return result


@router.put("/{provider_id}/approve")
def approve_provider(
    provider_id: str,
    user=Depends(get_current_user)
):
    require_admin(user)

    if not ObjectId.is_valid(provider_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid provider ID"
        )

    result = db.users.update_one(
        {
            "_id": ObjectId(provider_id),
            "role": "provider",
            "verification_status": "pending",
            "profile_completed": True
        },
        {
            "$set": {
                "verification_status": "approved",
                "is_available": True
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail=(
                "Pending provider not found or "
                "profile is incomplete"
            )
        )

    return {
        "message": "Provider approved successfully",
        "verification_status": "approved",
        "is_available": True
    }


@router.put("/{provider_id}/reject")
def reject_provider(
    provider_id: str,
    user=Depends(get_current_user)
):
    require_admin(user)

    if not ObjectId.is_valid(provider_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid provider ID"
        )

    result = db.users.update_one(
        {
            "_id": ObjectId(provider_id),
            "role": "provider",
            "verification_status": "pending"
        },
        {
            "$set": {
                "verification_status": "rejected",
                "is_available": False
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Pending provider not found"
        )

    return {
        "message": "Provider application rejected",
        "verification_status": "rejected",
        "is_available": False
    }