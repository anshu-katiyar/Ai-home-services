
import hashlib
import secrets
import uuid

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.database import (
    users_collection,
    admin_invitations_collection
)
from app.dependencies.auth import get_current_user
from app.models.user import AdminInviteRequest


router = APIRouter(
    prefix="/owner",
    tags=["Owner Management"]
)


def require_owner(user):
    if user.get("role") != "owner":
        raise HTTPException(
            status_code=403,
            detail="Only the Owner can perform this action"
        )


def hash_invitation_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode("utf-8")).hexdigest()


# CREATE ADMIN INVITATION
@router.post("/admin-invitations")
def create_admin_invitation(
    payload: AdminInviteRequest,
    user=Depends(get_current_user)
):
    require_owner(user)

    email = str(payload.email).strip().lower()

    existing_user = users_collection.find_one({"email": email})

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="An account with this email already exists"
        )

    # Invalidate any previous active invitation for this email
    admin_invitations_collection.update_many(
        {
            "email": email,
            "status": "active"
        },
        {
            "$set": {
                "status": "revoked",
                "revoked_at": datetime.now(timezone.utc)
            }
        }
    )

    pin = secrets.token_hex(6).upper()
    now = datetime.now(timezone.utc)

    invitation = {
        "invitation_id": str(uuid.uuid4()),
        "email": email,
        "pin_hash": hash_invitation_pin(pin),
        "status": "active",
        "created_by": user.get("email"),
        "created_at": now,
        "expires_at": now + timedelta(minutes=15)
    }

    admin_invitations_collection.insert_one(invitation)

    return {
        "message": "Admin invitation created successfully",
        "email": email,
        "invitation_pin": pin,
        "expires_in_minutes": 15,
        "single_use": True
    }


# REVOKE ADMIN ACCESS
@router.delete("/admins/{email}")
def revoke_admin_access(
    email: str,
    user=Depends(get_current_user)
):
    require_owner(user)

    email = email.strip().lower()

    target = users_collection.find_one({"email": email})

    if not target:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    if target.get("role") == "owner":
        raise HTTPException(
            status_code=403,
            detail="Owner access cannot be revoked through this endpoint"
        )

    if target.get("role") != "admin":
        raise HTTPException(
            status_code=400,
            detail="This account is not an Admin"
        )

    result = users_collection.update_one(
        {
            "_id": target["_id"],
            "role": "admin"
        },
        {
            "$set": {
                "role": "customer",
                "admin_revoked_at": datetime.now(timezone.utc),
                "admin_revoked_by": user.get("email")
            },
            "$inc": {
                "token_version": 1
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Admin access could not be revoked"
        )

    return {
        "message": "Admin access revoked successfully",
        "email": email,
        "new_role": "customer"
    }


# LIST ALL ADMIN ACCOUNTS
@router.get("/admins")
def get_admin_accounts(
    user=Depends(get_current_user)
):
    require_owner(user)

    admins = list(
        users_collection.find(
            {"role": "admin"},
            {
                "password": 0
            }
        ).sort("created_at", -1)
    )

    data = []

    for admin in admins:
        data.append({
            "id": str(admin["_id"]),
            "full_name": admin.get("full_name", ""),
            "email": admin.get("email", ""),
            "created_at": admin.get("created_at")
        })

    return data
