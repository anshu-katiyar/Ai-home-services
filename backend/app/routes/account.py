
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime, timezone
from uuid import uuid4
import re

from app.dependencies.auth import get_current_user
from app.database import users_collection

from app.database import users_collection, mobile_otps_collection

router = APIRouter(
    prefix="/account",
    tags=["Account"]
)


class AccountProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )
    mobile_number: Optional[str] = None


class AddressInput(BaseModel):
    label: Literal["Home", "Work", "Company", "Office", "Other"] = "Home"

    receiver_name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., pattern=r"^[6-9]\d{9}$")
    alternate_phone: Optional[str] = Field(
        default=None,
        pattern=r"^[6-9]\d{9}$"
    )

    flat_house_no: str = Field(..., min_length=1, max_length=100)
    building_name: Optional[str] = Field(default=None, max_length=150)
    address_line: str = Field(..., min_length=5, max_length=250)
    landmark: Optional[str] = Field(default=None, max_length=150)

    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., pattern=r"^\d{6}$")

    region: Literal["Urban", "Rural"] = "Urban"
    is_default: bool = False

def get_safe_profile(user):
    return {
        "full_name": user.get("full_name", ""),
        "email": user.get("email", ""),
        "mobile_number": user.get("mobile_number"),
        "profile_image_url": user.get("profile_image_url"),
        "mobile_verified": user.get("mobile_verified", False),
        "role": user.get("role", "customer"),
        "addresses": user.get("addresses", []),
        "created_at": user.get("created_at")
    }


def get_user_or_404(email):
    user = users_collection.find_one({"email": email})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    return user


@router.get("/me")
def get_my_account(current_user: dict = Depends(get_current_user)):
    user = get_user_or_404(current_user.get("email"))
    return get_safe_profile(user)


@router.put("/me")
def update_my_account(
    data: AccountProfileUpdate,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    updates = {}

    if data.full_name is not None:
        name = data.full_name.strip()

        if len(name) < 2:
            raise HTTPException(
                status_code=400,
                detail="Name must contain at least 2 characters"
            )

        updates["full_name"] = name

    if data.mobile_number is not None:
        mobile = data.mobile_number.strip()

        if mobile and not re.fullmatch(r"[6-9]\d{9}", mobile):
            raise HTTPException(
                status_code=400,
                detail="Enter a valid 10-digit Indian mobile number"
            )

        if mobile != user.get("mobile_number", ""):
           updates["mobile_number"] = mobile or None
           updates["mobile_verified"] = False
           updates["mobile_verified_at"] = None

           mobile_otps_collection.delete_many({
                "email": email
        })
    if updates:
        users_collection.update_one(
            {"email": email},
            {"$set": updates}
        )

    updated_user = get_user_or_404(email)

    return {
        "message": "Account updated successfully",
        "profile": get_safe_profile(updated_user)
    }


@router.get("/addresses")
def get_my_addresses(
    current_user: dict = Depends(get_current_user)
):
    user = get_user_or_404(current_user.get("email"))

    return user.get("addresses", [])


@router.post("/addresses")
def add_address(
    data: AddressInput,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    addresses = user.get("addresses", [])

    new_address = data.model_dump()
    new_address["id"] = str(uuid4())
    new_address["created_at"] = datetime.now(timezone.utc)

    if new_address["is_default"] or not addresses:
        for address in addresses:
            address["is_default"] = False
        new_address["is_default"] = True

    addresses.append(new_address)

    users_collection.update_one(
        {"email": email},
        {"$set": {"addresses": addresses}}
    )

    return {
        "message": "Address added successfully",
        "address": new_address
    }


@router.put("/addresses/{address_id}")
def update_address(
    address_id: str,
    data: AddressInput,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    addresses = user.get("addresses", [])

    index = next(
        (
            i for i, address in enumerate(addresses)
            if address.get("id") == address_id
        ),
        None
    )

    if index is None:
        raise HTTPException(
            status_code=404,
            detail="Address not found"
        )

    updated_address = data.model_dump()
    updated_address["id"] = address_id
    updated_address["created_at"] = addresses[index].get(
        "created_at"
    )

    if updated_address["is_default"]:
        for address in addresses:
            address["is_default"] = False

    addresses[index] = updated_address

    if not any(address.get("is_default") for address in addresses):
        addresses[0]["is_default"] = True

    users_collection.update_one(
        {"email": email},
        {"$set": {"addresses": addresses}}
    )

    return {
        "message": "Address updated successfully",
        "address": updated_address
    }


@router.delete("/addresses/{address_id}")
def delete_address(
    address_id: str,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    addresses = user.get("addresses", [])

    target = next(
        (
            address for address in addresses
            if address.get("id") == address_id
        ),
        None
    )

    if target is None:
        raise HTTPException(
            status_code=404,
            detail="Address not found"
        )

    addresses = [
        address for address in addresses
        if address.get("id") != address_id
    ]

    if addresses and not any(
        address.get("is_default") for address in addresses
    ):
        addresses[0]["is_default"] = True

    users_collection.update_one(
        {"email": email},
        {"$set": {"addresses": addresses}}
    )

    return {"message": "Address deleted successfully"}


@router.put("/addresses/{address_id}/default")
def set_default_address(
    address_id: str,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    addresses = user.get("addresses", [])

    if not any(
        address.get("id") == address_id
        for address in addresses
    ):
        raise HTTPException(
            status_code=404,
            detail="Address not found"
        )

    for address in addresses:
        address["is_default"] = (
            address.get("id") == address_id
        )

    users_collection.update_one(
        {"email": email},
        {"$set": {"addresses": addresses}}
    )

    return {"message": "Default address updated successfully"}
from io import BytesIO
from fastapi import UploadFile, File
import cloudinary.uploader
from app.utils import cloudinary_config

@router.post("/profile-photo")
def upload_profile_photo(
    current_user: dict = Depends(get_current_user),
    file: UploadFile = File(...)
):
    email = current_user.get("email")
    get_user_or_404(email)

    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/webp"
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WebP images are allowed"
        )

    try:
        image_data = file.file.read(5 * 1024 * 1024 + 1)

        if len(image_data) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="Image size must not exceed 5 MB"
            )

        if not image_data:
            raise HTTPException(
                status_code=400,
                detail="Please select an image"
            )

        file.file.seek(0)

        result = cloudinary.uploader.upload(
            file.file,
            folder="homeai/profile_photos",
            resource_type="image"
        )

        profile_image_url = result.get("secure_url")
        public_id = result.get("public_id")

        if not profile_image_url or not public_id:
            raise RuntimeError("Cloudinary did not return image details")

        users_collection.update_one(
            {"email": email},
            {
                "$set": {
                    "profile_image_url": profile_image_url,
                    "profile_image_public_id": public_id
                }
            }
        )

        return {
            "message": "Profile photo uploaded successfully",
            "profile_image_url": profile_image_url
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Profile photo upload failed: {str(e)}"
        )
    finally:
        file.file.close()



from app.utils.security import hash_password, verify_password


class ChangePasswordInput(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=72)
    confirm_password: str = Field(..., min_length=8, max_length=72)


@router.put("/change-password")
def change_password(
    data: ChangePasswordInput,
    current_user: dict = Depends(get_current_user)
):
    email = current_user.get("email")
    user = get_user_or_404(email)

    if not verify_password(data.current_password, user["password"]):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect"
        )

    if data.new_password != data.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="New password and confirm password do not match"
        )

    if data.current_password == data.new_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password"
        )

    if len(data.new_password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=400,
            detail="Password must not exceed 72 bytes"
        )

    users_collection.update_one(
        {"email": email},
        {
            "$set": {
                "password": hash_password(data.new_password)
            },
            "$inc": {
                "token_version": 1
            }
        }
    )

    return {
        "message": "Password changed successfully. Please login again."
    }
