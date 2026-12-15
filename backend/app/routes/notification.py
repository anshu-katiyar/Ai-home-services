from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database import db
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


def get_user_email(current_user):
    email = current_user.get("email")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Authenticated user email not found"
        )

    return email


@router.get("/")
def get_notifications(
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    notifications = list(
        db.notifications.find({
            "receiver_email": email
        }).sort("created_at", -1).limit(100)
    )

    data = []

    for notification in notifications:
        data.append({
            "id": str(notification["_id"]),
            "title": notification.get("title", "Notification"),
            "message": notification.get("message", ""),
            "type": notification.get("type", "booking"),
            "is_read": notification.get("is_read", False),
            "created_at": notification.get("created_at")
        })

    return data


@router.get("/unread-count")
def get_unread_count(
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    count = db.notifications.count_documents({
        "receiver_email": email,
        "is_read": False
    })

    return {
        "unread_count": count
    }


@router.put("/read/{notification_id}")
def mark_as_read(
    notification_id: str,
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid notification ID"
        )

    result = db.notifications.update_one(
        {
            "_id": ObjectId(notification_id),
            "receiver_email": email
        },
        {
            "$set": {
                "is_read": True
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "message": "Notification marked as read"
    }


@router.put("/read-all")
def mark_all_as_read(
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    result = db.notifications.update_many(
        {
            "receiver_email": email,
            "is_read": False
        },
        {
            "$set": {
                "is_read": True
            }
        }
    )

    return {
        "message": "All notifications marked as read",
        "updated_count": result.modified_count
    }