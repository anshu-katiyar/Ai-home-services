
import os
from fastapi import FastAPI
from app.routes.auth import router as auth_router
from fastapi.middleware.cors import CORSMiddleware
from app.routes.service import router as service_router
from app.routes.booking import router as booking_router
from app.routes.provider import router as provider_router
from app.routes.admin import router as admin_router
from app.routes.admin_management import router as admin_management_router
# from app.routes import notification
from app.routes import websocket
from app.routes.payment import router as payment_router
from app.routes.review import router as review_router
from app.routes.provider_location import router as provider_location_router
from app.routes.recommendation import router as recommendation_router
from app.routes.provider_profile import router as provider_profile_router
from app.routes.ai_assistant import router as ai_assistant_router
from app.routes.ai_conversations import router as ai_conversations_router
from app.routes.ai_feedback import router as ai_feedback_router

from app.routes.admin_provider import router as admin_provider_router
from app.routes.notification import router as notifications_router
from app.routes.account import router as account_router
from app.routes.support import router as support_router


app = FastAPI(
    title="HomeAI API"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(service_router)

app.include_router(booking_router)
app.include_router(provider_router)
app.include_router(admin_router)
app.include_router(admin_management_router)
# app.include_router(notification.router)
app.include_router(websocket.router)
app.include_router(payment_router)
app.include_router(review_router)
app.include_router(provider_location_router)
app.include_router(recommendation_router)
app.include_router(provider_profile_router)
app.include_router(ai_assistant_router)
app.include_router(ai_conversations_router)
app.include_router(ai_feedback_router)
app.include_router(admin_provider_router)
app.include_router(notifications_router)
app.include_router(account_router)
app.include_router(support_router)
@app.get("/")
def home():
    return {
        "message": "HomeAI Backend Running 🚀"
    }