
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signupUser, signupAdmin } from "../services/authService";

export default function Signup() {
  const navigate = useNavigate();

  const [full_name, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [invitation_pin, setInvitationPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    const payload = {
      full_name: full_name.trim(),
      email: email.trim(),
      password
    };

    try {
      if (role === "admin") {
        await signupAdmin({
          ...payload,
          invitation_pin
        });
      } else {
        await signupUser({
          ...payload,
          role
        });
      }

      alert(
        "Account created successfully. Please login. You can add and verify your mobile number from Profile."
      );

      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.detail || "Signup Failed");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white p-3.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 transition-colors duration-300 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900 md:p-10">

        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Create your HomeAI account
          </p>
        </div>

        <form onSubmit={handleSignup} className="mt-8 space-y-5">

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Enter your full name"
              className={inputClass}
              value={full_name}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              maxLength={100}
            />
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <input
              type="password"
              placeholder="Create a password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Password must be at least 8 characters.
            </p>
          </div>

          {/* Account Role */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Account Type
            </label>
            <select
              className={inputClass}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="customer">Customer</option>
              <option value="provider">Service Provider</option>
              <option value="admin">Admin (Invitation Required)</option>
            </select>
          </div>

          {/* Admin Invitation PIN */}
          {role === "admin" && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Owner Invitation PIN
              </label>

              <input
                type="text"
                placeholder="Enter your invitation PIN"
                className={inputClass}
                value={invitation_pin}
                onChange={(e) =>
                  setInvitationPin(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                  )
                }
                minLength={8}
                maxLength={12}
                pattern="[A-Z0-9]{8,12}"
                required
              />

              <p className="text-xs text-slate-600 dark:text-slate-400">
                Ask the HomeAI Owner for a valid, unused invitation PIN.
              </p>
            </div>
          )}

          {/* Signup Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 p-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?
          <Link
            to="/login"
            className="ml-2 font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Login
          </Link>
        </p>

        <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500">
          Secure account registration powered by HomeAI
        </p>

      </div>
    </div>
  );
}
