
import hashlib
import hmac

from app.utils.razorpay_client import client
from app.config import RAZORPAY_KEY_SECRET


def create_order(amount):
    amount_paise = int(round(float(amount) * 100))

    if amount_paise <= 0:
        raise ValueError("Invalid payment amount")

    order = client.order.create({
        "amount": amount_paise,
        "currency": "INR",
        "payment_capture": 1
    })

    return order


def verify_payment_signature(order_id, payment_id, signature):

    if not RAZORPAY_KEY_SECRET:
        raise ValueError("Razorpay secret key is not configured")

    if not all([order_id, payment_id, signature]):
        return False

    generated_signature = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(
        generated_signature,
        signature
    )


def fetch_payment(payment_id):

    if not payment_id:
        raise ValueError("Payment ID is required")

    return client.payment.fetch(payment_id)
