
from pymongo import MongoClient, ASCENDING, DESCENDING
from app.config import MONGODB_URI, DATABASE_NAME

client = MongoClient(MONGODB_URI)

try:
    client.admin.command("ping")
    print("✅ MongoDB Connected Successfully")
except Exception as e:
    print("❌ MongoDB Connection Error:")
    print(e)

db = client[DATABASE_NAME]

users_collection = db["users"]
ai_conversations_collection = db["ai_conversations"]
ai_feedback_collection = db["ai_feedback"]

# Owner-controlled Admin invitations
admin_invitations_collection = db["admin_invitations"]

admin_invitations_collection.create_index(
    [("invitation_id", ASCENDING)],
    unique=True
)

admin_invitations_collection.create_index(
    [("email", ASCENDING), ("status", ASCENDING)]
)

# Mobile OTP verification
mobile_otps_collection = db["mobile_otps"]

mobile_otps_collection.create_index(
    [("email", ASCENDING), ("mobile_number", ASCENDING)],
    unique=True
)

mobile_otps_collection.create_index(
    [("expires_at", ASCENDING)],
    expireAfterSeconds=0
)

print("✅ Mobile OTP collection ready")
