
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
    "mb-4 w-full rounded-xl border border-gray-300 bg-white p-3.5 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400";

  const buttonClass =
    "w-full rounded-xl bg-green-600 p-3.5 font-semibold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10 transition-colors duration-300 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-xl transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">

        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">
            {step === 1 && "Forgot Password"}
            {step === 2 && "Verify OTP"}
            {step === 3 && "Create New Password"}
          </h1>

          <p className="text-sm leading-relaxed text-gray-500 dark:text-slate-400">
            {step === 1 && "Enter your registered email address."}
            {step === 2 && "Enter the 6-digit OTP sent to your email."}
            {step === 3 && "Choose a strong new password."}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="mb-8 flex items-center gap-2">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step >= item
                  ? "bg-green-600"
                  : "bg-gray-200 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Email */}
        {step === 1 && (
          <form onSubmit={handleForgotPassword}>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
              Registered Email
            </label>

            <input
              type="email"
              placeholder="Enter your registered email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />

            <button disabled={loading} className={buttonClass}>
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </form>
        )}

        {/* Step 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOTP}>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
              6-Digit OTP
            </label>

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
              className="mt-4 w-full text-sm font-semibold text-green-700 transition hover:underline dark:text-green-400"
            >
              Change Email
            </button>
          </form>
        )}

        {/* Step 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
              New Password
            </label>

            <input
              type="password"
              placeholder="Enter new password"
              className={inputClass}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />

            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
              Confirm New Password
            </label>

            <input
              type="password"
              placeholder="Confirm new password"
              className={inputClass}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />

            <button disabled={loading} className={buttonClass}>
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => navigate("/login")}
          className="mt-6 w-full text-sm font-semibold text-gray-600 transition hover:text-green-700 dark:text-slate-400 dark:hover:text-green-400"
        >
          Back to Login
        </button>

      </div>
    </div>
  );
}
