
from datetime import datetime, timezone
from uuid import uuid4

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database import ai_conversations_collection
from app.dependencies.auth import get_current_user

router = APIRouter(
    prefix="/ai/conversations",
    tags=["AI Chat History"]
)


class CreateConversationRequest(BaseModel):
    title: str = Field(default="New Chat", min_length=1, max_length=100)


class SaveMessageRequest(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=10000)


def serialize_conversation(conversation):
    return {
        "id": str(conversation["_id"]),
        "title": conversation.get("title", "New Chat"),
        "messages": conversation.get("messages", []),
        "created_at": conversation.get("created_at"),
        "updated_at": conversation.get("updated_at"),
    }


@router.post("/")
def create_conversation(
    payload: CreateConversationRequest,
    current_user: dict = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    conversation = {
        "user_email": current_user["email"],
        "title": payload.title.strip() or "New Chat",
        "messages": [],
        "created_at": now,
        "updated_at": now,
    }

    result = ai_conversations_collection.insert_one(conversation)
    conversation["_id"] = result.inserted_id

    return serialize_conversation(conversation)


@router.get("/")
def get_conversations(
    current_user: dict = Depends(get_current_user)
):
    conversations = ai_conversations_collection.find(
        {"user_email": current_user["email"]}
    ).sort("updated_at", -1)

    return [
        serialize_conversation(conversation)
        for conversation in conversations
    ]


@router.get("/{conversation_id}")
def get_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(conversation_id):
        raise HTTPException(status_code=400, detail="Invalid conversation ID")

    conversation = ai_conversations_collection.find_one({
        "_id": ObjectId(conversation_id),
        "user_email": current_user["email"]
    })

    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return serialize_conversation(conversation)


@router.post("/{conversation_id}/messages")
def save_message(
    conversation_id: str,
    payload: SaveMessageRequest,
    current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(conversation_id):
        raise HTTPException(status_code=400, detail="Invalid conversation ID")

    if payload.role not in {"user", "assistant"}:
        raise HTTPException(status_code=422, detail="Invalid message role")

    message = {
        "id": str(uuid4()),
        "role": payload.role,
        "content": payload.content.strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    result = ai_conversations_collection.update_one(
        {
            "_id": ObjectId(conversation_id),
            "user_email": current_user["email"]
        },
        {
            "$push": {"messages": message},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {"message": "Message saved successfully", "data": message}


@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(conversation_id):
        raise HTTPException(status_code=400, detail="Invalid conversation ID")

    result = ai_conversations_collection.delete_one({
        "_id": ObjectId(conversation_id),
        "user_email": current_user["email"]
    })

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {"message": "Conversation deleted successfully"}
