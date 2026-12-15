
import api from "./api";

// Create Razorpay order using booking ID
export const createOrder = async (bookingId) => {
    const response = await api.post("/payment/create-order", {
        booking_id: bookingId
    });

    return response.data;
};

// Verify Razorpay payment on backend
export const verifyPayment = async (paymentData) => {
    const response = await api.post("/payment/verify", paymentData);

    return response.data;
};
