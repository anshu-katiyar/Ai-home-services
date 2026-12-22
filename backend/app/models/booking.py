from pydantic import BaseModel, Field
from typing import Optional


class Booking(BaseModel):
    service_id: str

    # Assigned or recommended provider
    provider_id: Optional[str] = None

    # Booking address
    address: str
    address_id: Optional[str] = None
    address_details: Optional[dict] = None

    # Customer contact details
    contact_name: Optional[str] = None
    contact_phone: Optional[str] = Field(
        default=None,
        pattern=r"^[6-9]\d{9}$"
    )
    alternate_phone: Optional[str] = Field(
        default=None,
        pattern=r"^[6-9]\d{9}$"
    )

    # Booking schedule
    booking_date: str
    booking_time: str

    latitude: Optional[float] = None
    longitude: Optional[float] = None

    # Payment details
    payment_method: Optional[str] = "COD"
    payment_id: Optional[str] = None
    order_id: Optional[str] = None
    payment_status: Optional[str] = "Pending"

    # Booking lifecycle
    status: str = "Pending"

    # Recommendation tracking
    recommendation_impression_id: Optional[str] = None
    recommended_position: Optional[int] = None
    recommendation_source: Optional[str] = None