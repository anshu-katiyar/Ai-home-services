
import { useEffect, useState } from "react";
import {
    addReview,
    generateAIReview,
    getBookingReview,
    updateReview
} from "../services/reviewService";

export default function ReviewForm({ bookingId, providerId }) {
    const [rating, setRating] = useState(5);
    const [review, setReview] = useState("");

    const [existingReview, setExistingReview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let active = true;

        const loadReview = async () => {
            try {
                const response = await getBookingReview(bookingId);

                if (active) {
                    setExistingReview(response.data);
                    setRating(response.data.rating);
                    setReview(response.data.review || "");
                }
            } catch (error) {
                if (error.response?.status === 404 && active) {
                    setExistingReview(null);
                } else {
                    console.error("Review loading failed:", error);
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadReview();

        return () => {
            active = false;
        };
    }, [bookingId]);

    const handleGenerate = async () => {
        try {
            setGenerating(true);

            const response = await generateAIReview({
                booking_id: bookingId,
                rating,
                experience: review
            });

            setReview(response.data.review || "");
        } catch (error) {
            alert(
                error.response?.data?.detail ||
                "AI review generation failed"
            );
        } finally {
            setGenerating(false);
        }
    };

    const handleSubmit = async () => {
        try {
            setSaving(true);

            await addReview({
                booking_id: bookingId,
                provider_id: providerId,
                rating,
                review
            });

            setExistingReview({
                rating,
                review
            });

            setEditing(false);
            alert("Review submitted successfully!");
        } catch (error) {
            alert(
                error.response?.data?.detail ||
                "Failed to submit review"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleUpdate = async () => {
        try {
            setSaving(true);

            await updateReview(bookingId, {
                rating,
                review
            });

            setExistingReview({
                ...existingReview,
                rating,
                review
            });

            setEditing(false);
            alert("Review updated successfully!");
        } catch (error) {
            alert(
                error.response?.data?.detail ||
                "Failed to update review"
            );
        } finally {
            setSaving(false);
        }
    };

    const cancelEdit = () => {
        setRating(existingReview.rating);
        setReview(existingReview.review || "");
        setEditing(false);
    };

    if (loading) {
        return (
            <p className="mt-4 text-sm text-gray-500">
                Loading review...
            </p>
        );
    }

    // Already submitted: show rating and review only
    if (existingReview && !editing) {
        return (
            <div className="mt-5 rounded-xl border bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="font-bold text-lg">
                            Your Review
                        </h3>

                        <p className="mt-1 text-amber-500 text-xl">
                            {"★".repeat(existingReview.rating)}
                            <span className="text-gray-300">
                                {"★".repeat(5 - existingReview.rating)}
                            </span>
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                    >
                        Edit Review
                    </button>
                </div>

                {existingReview.review ? (
                    <p className="mt-3 text-gray-700 whitespace-pre-wrap">
                        {existingReview.review}
                    </p>
                ) : (
                    <p className="mt-3 text-sm text-gray-500">
                        No written feedback.
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="mt-5 rounded-xl border bg-white p-5">
            <h2 className="mb-4 text-xl font-bold">
                {existingReview ? "Edit Your Review" : "Rate Your Service"}
            </h2>

            <label className="mb-2 block font-medium">
                Your Rating
            </label>

            <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-lg border p-3"
            >
                <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
                <option value="4">⭐⭐⭐⭐ Very Good</option>
                <option value="3">⭐⭐⭐ Good</option>
                <option value="2">⭐⭐ Poor</option>
                <option value="1">⭐ Very Poor</option>
            </select>

            <label className="mb-2 mt-5 block font-medium">
                Your Review
            </label>

            <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                maxLength={2000}
                rows={5}
                placeholder="Write your experience or generate a review with AI..."
                className="w-full rounded-lg border p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="mt-4 flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating || saving}
                    className="rounded-lg bg-purple-600 px-5 py-3 text-white hover:bg-purple-700 disabled:opacity-50"
                >
                    {generating ? "Generating..." : "✨ Generate with AI"}
                </button>

                <button
                    type="button"
                    onClick={existingReview ? handleUpdate : handleSubmit}
                    disabled={saving || generating}
                    className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {saving
                        ? "Saving..."
                        : existingReview
                            ? "Save Changes"
                            : "Submit Review"}
                </button>

                {existingReview && (
                    <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={saving || generating}
                        className="rounded-lg border px-5 py-3 text-gray-700 hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                )}
            </div>
        </div>
    );
}
