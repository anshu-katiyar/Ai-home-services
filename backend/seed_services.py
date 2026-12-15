
from app.database import db

services = [
    {
        "name": "Electrician",
        "category": "Electrical",
        "price": 299,
        "description": "Electrical repairs and installation",
        "image": "",
        "is_available": True,
    },
    {
        "name": "Plumber",
        "category": "Plumbing",
        "price": 199,
        "description": "Pipes, taps and water repairs",
        "image": "",
        "is_available": True,
    },
    {
        "name": "AC Repair",
        "category": "AC Service",
        "price": 499,
        "description": "AC service, repair and maintenance",
        "image": "",
        "is_available": True,
    },
    {
        "name": "Cleaning",
        "category": "Cleaning",
        "price": 399,
        "description": "Home and deep cleaning",
        "image": "",
        "is_available": True,
    },
    {
        "name": "Painting",
        "category": "Painting",
        "price": 999,
        "description": "Interior and exterior painting",
        "image": "",
        "is_available": True,
    },
    {
        "name": "Carpenter",
        "category": "Carpenter",
        "price": 299,
        "description": "Furniture repair and woodwork",
        "image": "",
        "is_available": True,
    },
    {
        "name": "Pest Control",
        "category": "Pest Control",
        "price": 499,
        "description": "Home pest inspection and treatment",
        "image": "",
        "is_available": True,
    },
    {
        "name": "RO Service",
        "category": "RO Service",
        "price": 249,
        "description": "RO repair and maintenance",
        "image": "",
        "is_available": True,
    },
]

added = 0
skipped = 0

for service in services:
    existing = db.services.find_one({
        "name": service["name"]
    })

    if existing:
        # Keep existing records and their prices unchanged.
        # Restore availability if the record is currently unavailable.
        if existing.get("is_available", True) is False:
            db.services.update_one(
                {"_id": existing["_id"]},
                {"$set": {"is_available": True}}
            )
        print(f"Already exists: {service['name']}")
        skipped += 1
        continue

    db.services.insert_one(service)
    print(f"Added: {service['name']}")
    added += 1

print(f"\nFinished. Added: {added}, Already present: {skipped}")
print("Total service records:", db.services.count_documents({}))
