
import api from "./api";

export const createBooking = (data) => {
  return api.post("/bookings/", data);
};

export const getBookings = () => {
  return api.get("/bookings/");
};

export const cancelBooking = (id) => {
  return api.put(`/bookings/cancel/${id}`);
};

// Check masked calling eligibility
export const checkCallEligibility = (bookingId) => {
  return api.get(`/bookings/${bookingId}/call-eligibility`);
};

// Create Razorpay order using the booking ID
export const createPaymentOrder = (amount) => {
  return api.post("/payment/create-order", {
    amount: amount,
  });
};

export const verifyPayment = (paymentData) => {
  return api.post("/payment/verify", paymentData);
};
