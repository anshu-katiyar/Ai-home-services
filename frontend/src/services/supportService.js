
import api from "./api";

export const createSupportTicket = async (data) => {
    const response = await api.post("/support/tickets", data);
    return response.data;
};

export const getMySupportTickets = async () => {
    const response = await api.get("/support/tickets");
    return response.data;
};

export const getSupportTicket = async (ticketId) => {
    const response = await api.get(`/support/tickets/${ticketId}`);
    return response.data;
};
