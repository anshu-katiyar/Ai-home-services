
from fastapi_mail import FastMail, MessageSchema

from app.utils.mail import conf


# --------------------------------------------------
# BOOKING EMAIL
# --------------------------------------------------

async def send_booking_email(
    email,
    subject,
    body
):
    message = MessageSchema(
        subject=subject,
        recipients=[email],
        body=body,
        subtype="plain"
    )

    fm = FastMail(conf)
    await fm.send_message(message)


# --------------------------------------------------
# PASSWORD RESET OTP EMAIL
# --------------------------------------------------

async def send_password_reset_otp(
    email: str,
    otp: str
):
    subject = "HomeAI - Password Reset OTP"

    body = f"""
Hello,

We received a request to reset your HomeAI account password.

Your password reset OTP is:

{otp}

This OTP is valid for 5 minutes.

For your security:
- Do not share this OTP with anyone.
- HomeAI support will never ask you for this OTP.
- If you did not request a password reset, ignore this email.

Regards,
HomeAI Security Team
"""

    message = MessageSchema(
        subject=subject,
        recipients=[email],
        body=body,
        subtype="plain"
    )

    fm = FastMail(conf)
    await fm.send_message(message)
