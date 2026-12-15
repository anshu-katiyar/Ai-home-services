
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.services.notification_service import create_notification
from app.database import db
from app.dependencies.auth import get_current_user
from datetime import datetime, timezone
from bson import ObjectId

router = APIRouter(
    prefix="/support",
    tags=["Help & Support"]
)


class SupportTicketCreate(BaseModel):
    subject: str = Field(min_length=5, max_length=120)
    category: str = Field(min_length=3, max_length=50)
    message: str = Field(min_length=10, max_length=2000)


def get_user_email(current_user):
    email = current_user.get("email")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Authenticated user email not found"
        )

    return email


@router.post("/tickets")
def create_support_ticket(
    data: SupportTicketCreate,
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    ticket = {
        "user_email": email,
        "user_role": current_user.get("role", "customer"),
        "subject": data.subject.strip(),
        "category": data.category.strip(),
        "message": data.message.strip(),
        "status": "open",
        "admin_reply": None,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }

    if not ticket["subject"] or not ticket["message"]:
        raise HTTPException(
            status_code=400,
            detail="Subject and message cannot be empty"
        )

    result = db.support_tickets.insert_one(ticket)

    return {
        "message": "Support ticket submitted successfully",
        "ticket_id": str(result.inserted_id),
        "status": "open"
    }


@router.get("/tickets")
def get_my_support_tickets(
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    tickets = list(
        db.support_tickets.find({
            "user_email": email
        }).sort("created_at", -1).limit(100)
    )

    return [
        {
            "id": str(ticket["_id"]),
            "subject": ticket.get("subject"),
            "category": ticket.get("category"),
            "message": ticket.get("message"),
            "status": ticket.get("status"),
            "admin_reply": ticket.get("admin_reply"),
            "created_at": ticket.get("created_at")
        }
        for ticket in tickets
    ]


@router.get("/tickets/{ticket_id}")
def get_support_ticket(
    ticket_id: str,
    current_user=Depends(get_current_user)
):
    email = get_user_email(current_user)

    if not ObjectId.is_valid(ticket_id):
        raise HTTPException(status_code=400, detail="Invalid ticket ID")

    ticket = db.support_tickets.find_one({
        "_id": ObjectId(ticket_id),
        "user_email": email
    })

    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    return {
        "id": str(ticket["_id"]),
        "subject": ticket.get("subject"),
        "category": ticket.get("category"),
        "message": ticket.get("message"),
        "status": ticket.get("status"),
        "admin_reply": ticket.get("admin_reply"),
        "created_at": ticket.get("created_at")
    }


# ---------------- ADMIN SUPPORT APIs ----------------

class AdminTicketReply(BaseModel):
    admin_reply: str = Field(min_length=2, max_length=2000)
    status: str = Field(default="in_progress")


def require_admin(current_user):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admins can access this action"
        )


# ADMIN: GET ALL SUPPORT TICKETS
@router.get("/admin/tickets")
def get_all_support_tickets(
    current_user=Depends(get_current_user)
):
    require_admin(current_user)

    tickets = list(
        db.support_tickets.find()
        .sort("created_at", -1)
        .limit(500)
    )

    return [
        {
            "id": str(ticket["_id"]),
            "user_email": ticket.get("user_email"),
            "user_role": ticket.get("user_role"),
            "subject": ticket.get("subject"),
            "category": ticket.get("category"),
            "message": ticket.get("message"),
            "status": ticket.get("status"),
            "admin_reply": ticket.get("admin_reply"),
            "created_at": ticket.get("created_at"),
            "updated_at": ticket.get("updated_at")
        }
        for ticket in tickets
    ]


# ADMIN: REPLY AND UPDATE TICKET STATUS
@router.put("/admin/tickets/{ticket_id}")
def admin_reply_support_ticket(
    ticket_id: str,
    data: AdminTicketReply,
    current_user=Depends(get_current_user)
):
    require_admin(current_user)

    if not ObjectId.is_valid(ticket_id):
        raise HTTPException(400, "Invalid ticket ID")

    allowed_statuses = ["open", "in_progress", "resolved"]

    if data.status not in allowed_statuses:
        raise HTTPException(
            400,
            "Status must be open, in_progress or resolved"
        )

    ticket = db.support_tickets.find_one({
        "_id": ObjectId(ticket_id)
    })

    if not ticket:
        raise HTTPException(404, "Support ticket not found")

    reply = data.admin_reply.strip()

    if len(reply) < 2:
        raise HTTPException(400, "Reply cannot be empty")

    now = datetime.now(timezone.utc)

    result = db.support_tickets.update_one(
        {"_id": ObjectId(ticket_id)},
        {
            "$set": {
                "admin_reply": reply,
                "status": data.status,
                "updated_at": now,
                "replied_by": current_user.get("email")
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(404, "Support ticket not found")

    try:
        create_notification(
            ticket.get("user_email"),
            "Support Ticket Updated",
            f"Admin replied to your ticket: {ticket.get('subject')}"
        )
    except Exception:
        pass

    return {
        "message": "Support ticket updated successfully",
        "status": data.status
    }