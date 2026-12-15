
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class UserSignup(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    mobile_number: Optional[str] = Field(
        default=None,
        pattern=r"^[6-9]\d{9}$"
    )
    role: Literal["customer", "provider"] = "customer"


# Owner creates an invitation for a specific email
class AdminInviteRequest(BaseModel):
    email: EmailStr


# Admin uses the invitation PIN to register
class AdminSignup(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    mobile_number: Optional[str] = Field(
        default=None,
        pattern=r"^[6-9]\d{9}$"
    )
    invitation_pin: str = Field(
        min_length=8,
        max_length=12,
        pattern=r"^[A-Za-z0-9]+$"
    )
