from datetime import datetime, timezone
from app.database import db


def get_eligible_providers(service):
    service_name = str(service.get("name", "")).strip().lower()
    service_category = str(service.get("category", "")).strip().lower()

    providers = db.users.find({
        "role": "provider",
        "verification_status": "approved",
        "is_available": True,
        "profile_completed": True
    })

    eligible = []

    for provider in providers:
        categories = [
            str(x).strip().lower()
            for x in provider.get("service_categories", [])
        ]

        skills = [
            str(x).strip().lower()
            for x in provider.get("skills", [])
        ]

        category_match = (
            service_category in categories
            or service_name in skills
            or "all" in skills
            or any(
                skill and skill in service_name
                for skill in skills
            )
        )

        if category_match and provider.get("email"):
            eligible.append({
                "provider_id": str(provider["_id"]),
                "provider_email": provider["email"],
                "provider_name": provider.get(
                    "full_name", "HomeAI Provider"
                ),
                "response": "Pending",
                "offered_at": datetime.now(timezone.utc)
            })

    return eligible