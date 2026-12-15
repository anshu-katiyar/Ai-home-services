
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from app.database import db, users_collection
from app.config import SECRET_KEY
from app.utils.security import hash_password
from app.services.email_service import send_password_reset_otp


reset_collection = db.password_reset_requests

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_SECONDS = 60
OTP_MAX_SENDS_PER_HOUR = 3
RESET_TOKEN_EXPIRY_MINUTES = 10


def current_time():
    return datetime.now(timezone.utc)


def hash_value(value: str):
    return hmac.new(
        SECRET_KEY.encode("utf-8"),
        value.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def get_otp_hash(email: str, otp: str, salt: str):
    return hash_value(f"{email}:{salt}:{otp}")


# --------------------------------------------------
# REQUEST PASSWORD RESET
# --------------------------------------------------

async def request_password_reset(email: str):

    email = email.strip().lower()
    now = current_time()

    user = users_collection.find_one({
        "email": email
    })

    # Do not reveal whether an account exists
    if not user:
        return

    existing = reset_collection.find_one({
        "email": email
    })

    if existing:
        last_sent = existing.get("last_sent_at")

        if last_sent:
            if last_sent.tzinfo is None:
                last_sent = last_sent.replace(
                    tzinfo=timezone.utc
                )

            if (now - last_sent).total_seconds() < OTP_RESEND_SECONDS:
                return

        window_start = existing.get("window_started_at")
        send_count = existing.get("sends_in_window", 0)

        if window_start:
            if window_start.tzinfo is None:
                window_start = window_start.replace(
                    tzinfo=timezone.utc
                )

            if now - window_start >= timedelta(hours=1):
                window_start = now
                send_count = 0
        else:
            window_start = now
            send_count = 0

        if send_count >= OTP_MAX_SENDS_PER_HOUR:
            return
    else:
        window_start = now
        send_count = 0

    otp = f"{secrets.randbelow(1000000):06d}"
    salt = secrets.token_hex(16)

    otp_hash = get_otp_hash(
        email,
        otp,
        salt
    )

    reset_collection.update_one(
        {"email": email},
        {
            "$set": {
                "email": email,
                "otp_hash": otp_hash,
                "otp_salt": salt,
                "otp_expires_at": (
                    now + timedelta(minutes=OTP_EXPIRY_MINUTES)
                ),
                "otp_attempts": 0,
                "verified": False,
                "reset_token_hash": None,
                "reset_token_expires_at": None,
                "last_sent_at": now,
                "window_started_at": window_start,
                "sends_in_window": send_count + 1
            }
        },
        upsert=True
    )

    try:
        await send_password_reset_otp(email, otp)

    except Exception:
        # Invalidate OTP if email delivery fails
        reset_collection.update_one(
            {
                "email": email,
                "otp_hash": otp_hash
            },
            {
                "$set": {
                    "otp_hash": None,
                    "verified": False
                }
            }
        )
        raise


# --------------------------------------------------
# VERIFY PASSWORD RESET OTP
# --------------------------------------------------

def verify_password_reset_otp(
    email: str,
    otp: str
):
    email = email.strip().lower()
    now = current_time()

    record = reset_collection.find_one({
        "email": email
    })

    if not record or not record.get("otp_hash"):
        return None

    expires_at = record.get("otp_expires_at")

    if not expires_at:
        return None

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if now >= expires_at:
        return None

    if record.get("verified"):
        return None

    attempts = record.get("otp_attempts", 0)

    if attempts >= OTP_MAX_ATTEMPTS:
        return None

    supplied_hash = get_otp_hash(
        email,
        str(otp),
        record.get("otp_salt", "")
    )

    if not hmac.compare_digest(
        supplied_hash,
        record["otp_hash"]
    ):
        reset_collection.update_one(
            {
                "_id": record["_id"],
                "verified": False,
                "otp_attempts": attempts
            },
            {
                "$inc": {
                    "otp_attempts": 1
                }
            }
        )
        return None

    reset_token = secrets.token_urlsafe(32)

    result = reset_collection.update_one(
        {
            "_id": record["_id"],
            "otp_hash": record["otp_hash"],
            "verified": False,
            "otp_attempts": attempts
        },
        {
            "$set": {
                "verified": True,
                "reset_token_hash": hash_value(reset_token),
                "reset_token_expires_at": (
                    now + timedelta(
                        minutes=RESET_TOKEN_EXPIRY_MINUTES
                    )
                ),
                "otp_hash": None
            }
        }
    )

    if result.modified_count != 1:
        return None

    return reset_token


# --------------------------------------------------
# RESET PASSWORD
# --------------------------------------------------

def reset_user_password(
    email: str,
    reset_token: str,
    new_password: str
):
    email = email.strip().lower()

    if len(new_password) < 8:
        raise ValueError(
            "Password must contain at least 8 characters"
        )

    if len(new_password) > 72:
        raise ValueError(
            "Password must not exceed 72 characters"
        )

    now = current_time()

    token_hash = hash_value(reset_token)

    record = reset_collection.find_one({
        "email": email,
        "verified": True,
        "reset_token_hash": token_hash
    })

    if not record:
        return False

    expires_at = record.get("reset_token_expires_at")

    if not expires_at:
        return False

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if now >= expires_at:
        return False

    new_hash = hash_password(new_password)

    user_result = users_collection.update_one(
        {"email": email},
        {
            "$set": {
                "password": new_hash
            },
            "$inc": {
                "token_version": 1
            }
        }
    )

    if user_result.modified_count != 1:
        return False

    # Consume reset token after successful password update
    reset_collection.update_one(
        {
            "_id": record["_id"],
            "reset_token_hash": token_hash
        },
        {
            "$set": {
                "verified": False,
                "reset_token_hash": None,
                "reset_token_expires_at": None,
                "otp_hash": None,
                "consumed_at": now
            }
        }
    )

    return True
