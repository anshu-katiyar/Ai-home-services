from app.database import db

def create_review(data):

    result = db.reviews.insert_one(data)

    return str(result.inserted_id)

def get_provider_reviews(provider_id):

    reviews = list(

        db.reviews.find(
            {
                "provider_id": provider_id
            }
        )

    )

    data = []

    total = 0

    for review in reviews:

        review["id"] = str(review["_id"])

        del review["_id"]

        total += review["rating"]

        data.append(review)

    average = 0

    if len(data) > 0:

        average = round(
            total / len(data),
            1
        )

    return {

        "average_rating": average,

        "total_reviews": len(data),

        "reviews": data

    }
    
def get_booking_review(booking_id):
    review = db.reviews.find_one({
        "booking_id": booking_id
    })

    if not review:
        return None

    review["id"] = str(review.pop("_id"))
    return review


def update_booking_review(booking_id, rating, review_text):
    result = db.reviews.update_one(
        {"booking_id": booking_id},
        {
            "$set": {
                "rating": rating,
                "review": review_text
            }
        }
    )

    return result.modified_count    