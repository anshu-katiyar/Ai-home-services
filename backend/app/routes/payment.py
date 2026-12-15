
from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.config import RAZORPAY_KEY_ID
from app.database import db
from app.dependencies.auth import get_current_user

from app.services.payment_service import (
    create_order,
    verify_payment_signature,
    fetch_payment
)

router = APIRouter(
    prefix="/payment",
    tags=["Payment"]
)


@router.post("/create-order")
def create_payment_order(
    data: dict,
    user=Depends(get_current_user)
):
    try:
        booking_id = data.get("booking_id")

        # Validate booking ID
        if not booking_id or not ObjectId.is_valid(booking_id):
            raise HTTPException(
                status_code=400,
                detail="Invalid booking ID"
            )

        # Find booking belonging to logged-in user
        booking = db.bookings.find_one({
            "_id": ObjectId(booking_id),
            "customer_email": user["email"]
        })

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found"
            )

        # Prevent duplicate payment
        if booking.get("payment_status") == "Paid":
            raise HTTPException(
                status_code=400,
                detail="Booking is already paid"
            )

        # Do not allow payment for closed bookings
        if booking.get("status") in [
            "Cancelled",
            "Rejected",
            "Completed"
        ]:
            raise HTTPException(
                status_code=400,
                detail="Payment is not allowed for this booking"
            )

        # Validate server-side booking amount
        amount = booking.get("amount")

        if (
            not isinstance(amount, (int, float))
            or isinstance(amount, bool)
            or amount <= 0
        ):
            raise HTTPException(
                status_code=400,
                detail="Invalid booking amount"
            )

        # Create Razorpay order
        order = create_order(amount)

        if not order or not order.get("id"):
            raise HTTPException(
                status_code=500,
                detail="Unable to create Razorpay order"
            )

        # Save Razorpay order ID against booking
        result = db.bookings.update_one(
            {
                "_id": booking["_id"],
                "customer_email": user["email"],
                "payment_status": {"$ne": "Paid"}
            },
            {
                "$set": {
                    "order_id": order["id"],
                    "payment_method": "Online"
                }
            }
        )

        if result.matched_count == 0:
            raise HTTPException(
                status_code=409,
                detail="Booking could not be updated"
            )

        return {
            "order_id": order["id"],
            "amount": order["amount"],
            "currency": order["currency"],
            "key_id": RAZORPAY_KEY_ID
        }

    except HTTPException:
        raise

    except Exception as e:
        print("CREATE PAYMENT ORDER ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to create payment order"
        )


@router.post("/verify")
def verify_payment(
    data: dict,
    user=Depends(get_current_user)
):
    try:
        booking_id = data.get("booking_id")
        order_id = data.get("razorpay_order_id")
        payment_id = data.get("razorpay_payment_id")
        signature = data.get("razorpay_signature")

        # Validate payment details
        if not all([
            booking_id,
            order_id,
            payment_id,
            signature
        ]):
            raise HTTPException(
                status_code=400,
                detail="Payment verification details are incomplete"
            )

        if not ObjectId.is_valid(booking_id):
            raise HTTPException(
                status_code=400,
                detail="Invalid booking ID"
            )

        # Find booking belonging to logged-in user
        booking = db.bookings.find_one({
            "_id": ObjectId(booking_id),
            "customer_email": user["email"]
        })

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found"
            )

        # Idempotency: allow the same verified payment again
        if booking.get("payment_status") == "Paid":
            if booking.get("payment_id") == payment_id:
                return {
                    "message": "Payment already verified",
                    "payment_status": "Paid",
                    "booking_id": booking_id
                }

            raise HTTPException(
                status_code=409,
                detail="Booking has already been paid"
            )

        # Prevent payment for closed bookings
        if booking.get("status") in [
            "Cancelled",
            "Rejected",
            "Completed"
        ]:
            raise HTTPException(
                status_code=400,
                detail="Payment is not allowed for this booking"
            )

        # Match Razorpay order with booking
        if booking.get("order_id") != order_id:
            raise HTTPException(
                status_code=400,
                detail="Order ID does not match this booking"
            )

        # Verify Razorpay signature
        signature_valid = verify_payment_signature(
            order_id,
            payment_id,
            signature
        )

        if not signature_valid:
            raise HTTPException(
                status_code=400,
                detail="Invalid payment signature"
            )

        # Fetch payment details directly from Razorpay
        payment = fetch_payment(payment_id)

        if not payment:
            raise HTTPException(
                status_code=400,
                detail="Unable to fetch payment details"
            )

        # Verify payment belongs to this order
        if payment.get("order_id") != order_id:
            raise HTTPException(
                status_code=400,
                detail="Payment order mismatch"
            )

        # Verify exact amount in paise
        expected_amount = int(
            round(float(booking["amount"]) * 100)
        )

        if payment.get("amount") != expected_amount:
            raise HTTPException(
                status_code=400,
                detail="Payment amount mismatch"
            )

        # Verify currency
        if payment.get("currency") != "INR":
            raise HTTPException(
                status_code=400,
                detail="Invalid payment currency"
            )

        # Only captured payments can be marked Paid
        if payment.get("status") != "captured":
            raise HTTPException(
                status_code=400,
                detail="Payment is not captured yet"
            )

        # Update booking only if it is still unpaid
        result = db.bookings.update_one(
            {
                "_id": booking["_id"],
                "customer_email": user["email"],
                "order_id": order_id,
                "payment_status": {"$ne": "Paid"},
                "status": {
                    "$nin": [
                        "Cancelled",
                        "Rejected",
                        "Completed"
                    ]
                }
            },
            {
                "$set": {
                    "payment_id": payment_id,
                    "payment_status": "Paid",
                    "payment_method": "Online"
                }
            }
        )

        # Fetch updated booking
        updated_booking = db.bookings.find_one({
            "_id": booking["_id"],
            "customer_email": user["email"]
        })

        if not updated_booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found"
            )

        # Handle duplicate or concurrent verification safely
        if result.modified_count == 0:

            if (
                updated_booking.get("payment_status") == "Paid"
                and updated_booking.get("payment_id") == payment_id
            ):
                return {
                    "message": "Payment already verified",
                    "payment_status": "Paid",
                    "booking_id": booking_id
                }

            raise HTTPException(
                status_code=409,
                detail="Booking payment status could not be updated"
            )

        return {
            "message": "Payment verified successfully",
            "payment_status": "Paid",
            "booking_id": booking_id
        }

    except HTTPException:
        raise

    except Exception as e:
        print("PAYMENT VERIFICATION ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail="Payment verification failed"
        )
