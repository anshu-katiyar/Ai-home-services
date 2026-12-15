
import api from "./api";

export const getAllBookings = async () => {
    const response = await api.get("/admin/bookings");
    return response.data;
};

export const getProviders = async () => {
    const response = await api.get("/admin/providers");
    return response.data;
};

export const assignProvider = async (bookingId, providerId) => {
    const response = await api.put(
        `/admin/assign-provider/${bookingId}`,
        { provider_id: providerId }
    );
    return response.data;
};

export const acceptBooking = async (bookingId) => {
    const response = await api.put(
        `/admin/accept-booking/${bookingId}`
    );
    return response.data;
};

export const rejectBooking = async (bookingId) => {
    const response = await api.put(
        `/admin/reject-booking/${bookingId}`
    );
    return response.data;
};
