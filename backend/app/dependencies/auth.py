
from fastapi import Header, HTTPException

from app.utils.jwt_handler import verify_token
from app.database import users_collection


def get_current_user(
    authorization: str = Header(...)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Invalid Token"
        )

    token = authorization.split(" ", 1)[1].strip()
    payload = verify_token(token)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    email = payload.get("email")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Invalid token payload"
        )

    # Always fetch the latest account and role from MongoDB.
    user = users_collection.find_one(
        {"email": email},
        {"password": 0}
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    token_version = payload.get("token_version", 0)
    current_version = user.get("token_version", 0)

    if token_version != current_version:
        raise HTTPException(
            status_code=401,
            detail="Session expired. Please login again."
        )

    # Return the current database role, never the stale JWT role.
    return {
        "email": user["email"],
        "role": user.get("role", "customer"),
        "token_version": current_version
    }
