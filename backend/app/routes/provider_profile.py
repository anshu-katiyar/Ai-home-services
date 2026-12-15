
from fastapi import APIRouter, Depends, HTTPException

from app.database import db
from app.dependencies.auth import get_current_user
from app.models.provider_profile import ProviderProfileUpdate
router = APIRouter(
    prefix="/provider-profile",
    tags=["Provider Profile"]
)


@router.get("/me")
def get_my_profile(user=Depends(get_current_user)):
    if user.get("role") != "provider":
        raise HTTPException(
            status_code=403,
            detail="Only providers can access this profile"
        )

    profile = db.users.find_one(
        {"email": user["email"]},
        {
            "_id": 0,
            "full_name": 1,
            "email": 1,
            "role": 1,
            "service_categories": 1,
            "skills": 1,
            "is_available": 1
        }
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Provider not found"
        )

    profile.setdefault("service_categories", [])
    profile.setdefault("skills", [])
    profile.setdefault("is_available", True)

    return profile


@router.put("/me")
def update_my_profile(
    profile: ProviderProfileUpdate,
    user=Depends(get_current_user)
):
    if user.get("role") != "provider":
        raise HTTPException(
            status_code=403,
            detail="Only providers can update this profile"
        )

    result = db.users.update_one(
        {"email": user["email"], "role": "provider"},
        {"$set": profile.model_dump()}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Provider not found"
        )

    return {"message": "Provider profile updated successfully"}
from fastapi import APIRouter, Depends, HTTPException

from app.database import db
from app.dependencies.auth import get_current_user
from app.models.provider_profile import ProviderProfileUpdate

router = APIRouter(
    prefix="/provider-profile",
    tags=["Provider Profile"]
)


def require_provider(user):
    if user.get("role") != "provider":
        raise HTTPException(
            status_code=403,
            detail="Only providers can access this profile"
        )


@router.get("/me")
def get_my_profile(user=Depends(get_current_user)):
    require_provider(user)

    profile = db.users.find_one(
        {
            "email": user["email"],
            "role": "provider"
        },
        {
            "_id": 0,
            "full_name": 1,
            "email": 1,
            "role": 1,
            "service_categories": 1,
            "skills": 1,
            "experience_years": 1,
            "is_available": 1,
            "verification_status": 1,
            "profile_completed": 1
        }
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Provider not found"
        )

    profile.setdefault("service_categories", [])
    profile.setdefault("skills", [])
    profile.setdefault("experience_years", 0)
    profile.setdefault("is_available", False)
    profile.setdefault("verification_status", "pending")
    profile.setdefault("profile_completed", False)

    return profile


@router.put("/me")
def update_my_profile(
    profile: ProviderProfileUpdate,
    user=Depends(get_current_user)
):
    require_provider(user)

    categories = profile.service_categories
    skills = profile.skills

    if not categories:
        raise HTTPException(
            status_code=400,
            detail="Please select at least one service category"
        )

    if not skills:
        raise HTTPException(
            status_code=400,
            detail="Please add at least one skill"
        )

    result = db.users.update_one(
        {
            "email": user["email"],
            "role": "provider"
        },
        {
            "$set": {
                "service_categories": categories,
                "skills": skills,
                "experience_years": profile.experience_years,
                "profile_completed": True
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Provider not found"
        )

    return {
        "message": "Provider profile updated successfully",
        "profile_completed": True,
        "verification_status": "pending",
        "note": "Your profile details are saved. Admin approval is required before you can receive bookings."
    }