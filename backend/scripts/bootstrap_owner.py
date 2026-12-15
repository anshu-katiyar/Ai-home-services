
from datetime import datetime, timezone

from app.database import users_collection


def main():
    print("\n=== HomeAI Owner Account Setup ===\n")

    email = input("Existing Admin account email: ").strip().lower()

    account = users_collection.find_one({"email": email})

    if not account:
        print("Account not found. Setup cancelled.")
        return

    if account.get("role") != "admin":
        print("Selected account is not an Admin. Setup cancelled.")
        return

    if users_collection.find_one({"role": "owner"}):
        print("An Owner already exists. Setup cancelled.")
        return

    print("\nSelected account:", email)
    print("This account will become the HomeAI Owner.")
    print("Its existing password and account data will be preserved.")
    print("All other Admin accounts will remain Admin.")

    confirm = input("\nType PROMOTE-TO-OWNER: ")

    if confirm != "PROMOTE-TO-OWNER":
        print("Setup cancelled.")
        return

    result = users_collection.update_one(
        {
            "_id": account["_id"],
            "role": "admin"
        },
        {
            "$set": {
                "role": "owner",
                "owner_activated_at": datetime.now(timezone.utc)
            },
            "$inc": {"token_version": 1}
        }
    )

    if result.modified_count != 1:
        print("Owner promotion failed. Check database state.")
        return

    print("\nSUCCESS: Existing account promoted to Owner.")
    print("Other Admin accounts were not changed.")
    print("Please login again.")


if __name__ == "__main__":
    main()
