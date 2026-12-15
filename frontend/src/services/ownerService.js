
import api from "./api";

export const createAdminInvitation = async (email) => {
    const response = await api.post(
        "/owner/admin-invitations",
        { email }
    );
    return response.data;
};

export const getAdminAccounts = async () => {
    const response = await api.get("/owner/admins");
    return response.data;
};

export const revokeAdminAccess = async (email) => {
    const response = await api.delete(
        `/owner/admins/${encodeURIComponent(email)}`
    );
    return response.data;
};
