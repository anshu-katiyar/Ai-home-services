import api from "./api";

export const addReview = async (data) => {
    return await api.post("/reviews", data);
};

export const generateAIReview = async (data) => {
    return await api.post("/reviews/generate", data);
};

export const getBookingReview = async (bookingId) => {
    return await api.get(`/reviews/booking/${bookingId}`);
};

export const updateReview = async (bookingId, data) => {
    return await api.put(`/reviews/booking/${bookingId}`, data);
};

export const getReviews = async (providerId) => {
    const res = await api.get(`/reviews/${providerId}`);
    return res.data;
};