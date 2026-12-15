
from pydantic import BaseModel
from typing import Optional


class Booking(BaseModel):
    service_id: str

    # Assigned or recommended provider
    provider_id: Optional[str] = None

    # Booking details
    address: str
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
    
    recommendation_impression_id: Optional[str] = None
    recommended_position: Optional[int] = None
    recommendation_source: Optional[str] = None