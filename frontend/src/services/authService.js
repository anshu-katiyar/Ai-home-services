
import api from "./api";

export const loginUser = (data) => {
    return api.post("/auth/login", data);
};

export const signupUser = (data) => {
    return api.post("/auth/signup", data);
};

// Admin signup using Owner invitation PIN
export const signupAdmin = (data) => {
    return api.post("/auth/admin-signup", data);
};

// Forgot Password
export const forgotPassword = (data) => {
    return api.post("/auth/forgot-password", data);
};

// Verify OTP
export const verifyResetOTP = (data) => {
    return api.post("/auth/verify-reset-otp", data);
};

// Reset Password
export const resetPassword = (data) => {
    return api.post("/auth/reset-password", data);
};
