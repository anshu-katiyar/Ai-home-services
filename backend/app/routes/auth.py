
import logging
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from app.models.user import UserSignup, AdminSignup

from app.models.login import UserLogin
from app.database import users_collection

from app.utils.security import (
    hash_password,
    verify_password
)

from app.utils.jwt_handler import create_access_token

from app.services.password_reset_service import (
    request_password_reset,
    verify_password_reset_otp,
    reset_user_password
)

from app.database import (
    users_collection,
    admin_invitations_collection,
    mobile_otps_collection
)
from app.config import OTP_SECRET
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


logger = logging.getLogger(__name__)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ForgotPasswordRequest(BaseModel):
    email: str


class VerifyResetOTPRequest(BaseModel):
    email: str
    otp: str = Field(pattern=r"^\d{6}$")
    
class MobileOTPVerifyRequest(BaseModel):
    otp: str = Field(pattern=r"^\d{6}$")


class ResetPasswordRequest(BaseModel):
    email: str
    reset_token: str = Field(min_length=20)
    new_password: str = Field(min_length=8, max_length=72)


# --------------------------------------------------
# SIGNUP
# --------------------------------------------------

@router.post("/signup")
def signup(user: UserSignup):

    email = str(user.email).strip().lower()

    existing_user = users_collection.find_one({
        "email": email
    })

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    if user.mobile_number:
        existing_mobile = users_collection.find_one({
            "mobile_number": user.mobile_number
        })

        if existing_mobile:
            raise HTTPException(
                status_code=400,
                detail="Mobile number already exists"
            )

    user_data = {
        "full_name": user.full_name,
        "email": email,
        "password": hash_password(user.password),
        "role": user.role,
        "mobile_number": user.mobile_number,
        "mobile_verified": False,
        "token_version": 0
    }

    if user.role == "provider":
        user_data.update({
            "service_categories": [],
            "skills": [],
            "experience_years": 0,
            "is_available": False,
            "verification_status": "pending",
            "profile_completed": False
        })

    users_collection.insert_one(user_data)

    return {
        "message": "Signup Successful",
        "role": user.role
    }


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@router.post("/login")
def login(user: UserLogin):

    email = str(user.email).strip().lower()

    db_user = users_collection.find_one({
        "email": email
    })

    if not db_user or not verify_password(
        user.password,
        db_user["password"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token({
        "email": db_user["email"],
        "role": db_user["role"],
        "token_version": db_user.get("token_version", 0)
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": db_user["role"],
        "email": db_user["email"],
        "full_name": db_user["full_name"],
        "mobile_verified": db_user.get(
            "mobile_verified", False
        )
    }


# --------------------------------------------------
# FORGOT PASSWORD
# --------------------------------------------------

@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest):

    email = payload.email.strip().lower()

    try:
        await request_password_reset(email)

    except Exception:
        logger.exception("Password reset email delivery failed")

    # Same response whether account exists or not
    return {
        "message": (
            "If an account exists for this email, "
            "password reset instructions will be sent."
        )
    }


# --------------------------------------------------
# VERIFY RESET OTP
# --------------------------------------------------

@router.post("/verify-reset-otp")
def verify_reset_otp(payload: VerifyResetOTPRequest):

    email = payload.email.strip().lower()

    reset_token = verify_password_reset_otp(
        email=email,
        otp=payload.otp
    )

    if not reset_token:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP"
        )

    return {
        "message": "OTP verified successfully",
        "reset_token": reset_token
    }


# --------------------------------------------------
# RESET PASSWORD
# --------------------------------------------------

@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):

    email = payload.email.strip().lower()

    try:
        success = reset_user_password(
            email=email,
            reset_token=payload.reset_token,
            new_password=payload.new_password
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    if not success:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired reset session"
        )

    return {
        "message": "Password reset successful. Please login again."
    }


# --------------------------------------------------
# ADMIN SIGNUP - INVITATION PIN REQUIRED
# --------------------------------------------------

@router.post("/admin-signup")
def admin_signup(user: AdminSignup):

    email = str(user.email).strip().lower()
    now = datetime.now(timezone.utc)

    # Check whether email already exists
    if users_collection.find_one({"email": email}):
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    # Check duplicate mobile number
    if user.mobile_number:
        if users_collection.find_one({
            "mobile_number": user.mobile_number
        }):
            raise HTTPException(
                status_code=400,
                detail="Mobile number already exists"
            )

    # Hash the supplied invitation PIN
    pin_hash = hashlib.sha256(
        user.invitation_pin.encode("utf-8")
    ).hexdigest()

    # Atomically consume a valid, unexpired invitation
    invitation = admin_invitations_collection.find_one_and_update(
        {
            "email": email,
            "pin_hash": pin_hash,
            "status": "active",
            "expires_at": {"$gt": now}
        },
        {
            "$set": {
                "status": "used",
                "used_at": now
            }
        }
    )

    if not invitation:
        raise HTTPException(
            status_code=400,
            detail="Invalid, expired or already used invitation PIN"
        )

    # Assign Admin role only on the backend
    user_data = {
        "full_name": user.full_name,
        "email": email,
        "password": hash_password(user.password),
        "role": "admin",
        "mobile_number": user.mobile_number,
        "mobile_verified": False,
        "token_version": 0,
        "created_by_owner": invitation.get("created_by"),
        "created_at": now
    }

    try:
        users_collection.insert_one(user_data)

    except Exception:
        logger.exception("Admin account creation failed")
        raise HTTPException(
            status_code=500,
            detail="Admin account creation failed. Request a new invitation."
        )

    return {
        "message": "Admin account created successfully",
        "email": email,
        "role": "admin"
    }


# --------------------------------------------------
# MOBILE OTP VERIFICATION
# --------------------------------------------------

OTP_EXPIRY_MINUTES = 5
OTP_RESEND_SECONDS = 60
OTP_MAX_ATTEMPTS = 5


def _otp_hash(otp: str) -> str:
    if not OTP_SECRET:
        raise HTTPException(
            status_code=500,
            detail="OTP security configuration missing"
        )

    return hmac.new(
        OTP_SECRET.encode("utf-8"),
        otp.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def _utc_datetime(value):
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


@router.post("/mobile/send-otp")
def send_mobile_otp(
    current_user: dict = Depends(get_current_user)
):
    # Real SMS provider will be integrated later.
    # Never expose OTP through an API response.
    if os.getenv("APP_ENV", "development").lower() == "production":
        raise HTTPException(
            status_code=503,
            detail="SMS service is not configured"
        )

    email = current_user["email"]

    user = users_collection.find_one({"email": email})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    mobile_number = user.get("mobile_number")

    if not mobile_number:
        raise HTTPException(
            status_code=400,
            detail="Please add a mobile number to your account first"
        )

    if user.get("mobile_verified", False):
        raise HTTPException(
            status_code=400,
            detail="Mobile number is already verified"
        )

    now = datetime.now(timezone.utc)

    existing_otp = mobile_otps_collection.find_one({
        "email": email,
        "mobile_number": mobile_number
    })

    if existing_otp:
        last_sent = _utc_datetime(existing_otp["last_sent_at"])
        elapsed = (now - last_sent).total_seconds()

        if elapsed < OTP_RESEND_SECONDS:
            remaining = int(OTP_RESEND_SECONDS - elapsed) + 1

            raise HTTPException(
                status_code=429,
                detail=f"Please wait {remaining} seconds before requesting another OTP"
            )

    otp = f"{secrets.randbelow(1000000):06d}"

    mobile_otps_collection.replace_one(
        {
            "email": email,
            "mobile_number": mobile_number
        },
        {
            "email": email,
            "mobile_number": mobile_number,
            "otp_hash": _otp_hash(otp),
            "created_at": now,
            "last_sent_at": now,
            "expires_at": now + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            ),
            "attempts": 0
        },
        upsert=True
    )

    # Development testing only. Never log OTP in production.
    logger.warning(
        "Development mobile OTP for %s: %s",
        email,
        otp
    )

    return {
        "message": "OTP generated successfully. Check backend console.",
        "expires_in_seconds": OTP_EXPIRY_MINUTES * 60,
        "resend_after_seconds": OTP_RESEND_SECONDS
    }


@router.post("/mobile/verify-otp")
def verify_mobile_otp(
    payload: MobileOTPVerifyRequest,
    current_user: dict = Depends(get_current_user)
):
    email = current_user["email"]

    user = users_collection.find_one({"email": email})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    mobile_number = user.get("mobile_number")

    if not mobile_number:
        raise HTTPException(
            status_code=400,
            detail="No mobile number registered"
        )

    if user.get("mobile_verified", False):
        raise HTTPException(
            status_code=400,
            detail="Mobile number is already verified"
        )

    otp_record = mobile_otps_collection.find_one({
        "email": email,
        "mobile_number": mobile_number
    })

    if not otp_record:
        raise HTTPException(
            status_code=400,
            detail="Please request an OTP first"
        )

    now = datetime.now(timezone.utc)
    expires_at = _utc_datetime(otp_record["expires_at"])

    if now >= expires_at:
        mobile_otps_collection.delete_one({
            "_id": otp_record["_id"]
        })

        raise HTTPException(
            status_code=400,
            detail="OTP expired. Please request a new OTP."
        )

    if otp_record.get("attempts", 0) >= OTP_MAX_ATTEMPTS:
        raise HTTPException(
            status_code=429,
            detail="Maximum OTP attempts reached. Request a new OTP."
        )

    supplied_hash = _otp_hash(payload.otp)

    if not hmac.compare_digest(
        supplied_hash,
        otp_record["otp_hash"]
    ):
        mobile_otps_collection.update_one(
            {
                "_id": otp_record["_id"],
                "attempts": {"$lt": OTP_MAX_ATTEMPTS}
            },
            {"$inc": {"attempts": 1}}
        )

        raise HTTPException(
            status_code=400,
            detail="Invalid OTP"
        )

    result = users_collection.update_one(
        {
            "email": email,
            "mobile_number": mobile_number,
            "mobile_verified": {"$ne": True}
        },
        {
            "$set": {
                "mobile_verified": True,
                "mobile_verified_at": now
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=409,
            detail="Mobile verification could not be completed"
        )

    mobile_otps_collection.delete_one({
        "_id": otp_record["_id"]
    })

    return {
        "message": "Mobile number verified successfully",
        "mobile_verified": True
    }