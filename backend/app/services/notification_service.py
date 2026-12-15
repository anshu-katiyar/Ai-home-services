from datetime import datetime, timezone
from app.database import db


def create_notification(
    receiver_email,
    title,
    message,
    notification_type="booking"
):
    if not receiver_email:
        return None

    data = {
        "receiver_email": receiver_email,
        "title": title,
        "message": message,
        "type": notification_type,
        "is_read": False,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.notifications.insert_one(data)

    return str(result.inserted_id)