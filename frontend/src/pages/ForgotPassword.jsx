
import { useState } from "react";
import {
    forgotPassword,
    verifyResetOTP,
    resetPassword
} from "../services/authService";
import { useNavigate } from "react-router-dom";

export default function ForgotPassword() {
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            await forgotPassword({ email });
            alert("If your account exists, an OTP has been sent.");
            setStep(2);
        } catch (err) {
            alert(err.response?.data?.detail || "Request failed");
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await verifyResetOTP({ email, otp });
            setResetToken(res.data.reset_token);
            setStep(3);
        } catch (err) {
            alert(err.response?.data?.detail || "Invalid or expired OTP");
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }

        if (newPassword.length < 8 || newPassword.length > 72) {
            alert("Password must be between 8 and 72 characters");
            return;
        }

        setLoading(true);

        try {
            await resetPassword({
                email,
                reset_token: resetToken,
                new_password: newPassword
            });

            alert("Password reset successful. Please login.");
            navigate("/login");
        } catch (err) {
            alert(err.response?.data?.detail || "Password reset failed");
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        "w-full border border-gray-300 rounded-lg p-3 mb-4 focus:outline-none focus:ring-2 focus:ring-green-500";

    const buttonClass =
        "w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white p-3 rounded-lg font-semibold";

    return (
        <div className="min-h-screen flex justify-center items-center bg-gray-100 px-4">
            <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">

                <h1 className="text-2xl font-bold mb-2">
                    {step === 1 && "Forgot Password"}
                    {step === 2 && "Verify OTP"}
                    {step === 3 && "Create New Password"}
                </h1>

                <p className="text-gray-500 mb-6">
                    {step === 1 && "Enter your registered email address."}
                    {step === 2 && "Enter the 6-digit OTP sent to your email."}
                    {step === 3 && "Choose a strong new password."}
                </p>

                {step === 1 && (
                    <form onSubmit={handleForgotPassword}>
                        <input
                            type="email"
                            placeholder="Registered Email"
                            className={inputClass}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <button disabled={loading} className={buttonClass}>
                            {loading ? "Sending..." : "Send OTP"}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleVerifyOTP}>
                        <input
                            type="text"
                            placeholder="Enter 6-digit OTP"
                            className={inputClass}
                            value={otp}
                            onChange={(e) =>
                                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                            }
                            inputMode="numeric"
                            maxLength={6}
                            required
                        />

                        <button
                            disabled={loading || otp.length !== 6}
                            className={buttonClass}
                        >
                            {loading ? "Verifying..." : "Verify OTP"}
                        </button>

                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="w-full mt-4 text-green-700"
                        >
                            Change Email
                        </button>
                    </form>
                )}

                {step === 3 && (
                    <form onSubmit={handleResetPassword}>
                        <input
                            type="password"
                            placeholder="New Password"
                            className={inputClass}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            minLength={8}
                            maxLength={72}
                            required
                        />

                        <input
                            type="password"
                            placeholder="Confirm New Password"
                            className={inputClass}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            minLength={8}
                            maxLength={72}
                            required
                        />

                        <button disabled={loading} className={buttonClass}>
                            {loading ? "Updating..." : "Reset Password"}
                        </button>
                    </form>
                )}

                <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="w-full mt-5 text-gray-600 hover:text-green-700"
                >
                    Back to Login
                </button>

            </div>
        </div>
    );
}
