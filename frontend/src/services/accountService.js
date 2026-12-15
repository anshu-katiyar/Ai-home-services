
import api from "./api";

export const getMyAccount = async () => {
    const response = await api.get("/account/me");
    return response.data;
};

export const updateMyAccount = async (data) => {
    const response = await api.put("/account/me", data);
    return response.data;
};

// Mobile OTP Verification
export const sendMobileOTP = async () => {
    const response = await api.post("/auth/mobile/send-otp");
    return response.data;
};

export const verifyMobileOTP = async (otp) => {
    const response = await api.post("/auth/mobile/verify-otp", {
        otp
    });
    return response.data;
};

// Address management
export const getMyAddresses = async () => {
    const response = await api.get("/account/addresses");
    return response.data;
};

export const addMyAddress = async (data) => {
    const response = await api.post("/account/addresses", data);
    return response.data;
};

export const updateMyAddress = async (addressId, data) => {
    const response = await api.put(
        `/account/addresses/${addressId}`,
        data
    );
    return response.data;
};

export const deleteMyAddress = async (addressId) => {
    const response = await api.delete(
        `/account/addresses/${addressId}`
    );
    return response.data;
};

export const setDefaultMyAddress = async (addressId) => {
    const response = await api.put(
        `/account/addresses/${addressId}/default`
    );
    return response.data;
};
