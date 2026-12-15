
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
      alert(
        err.response?.data?.detail || "Signup Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md">

        <h1 className="text-3xl font-bold text-center text-blue-600">
          Create Account
        </h1>

        <p className="text-center text-sm text-gray-500 mt-2">
          Create your HomeAI account
        </p>

        <form onSubmit={handleSignup} className="space-y-5 mt-8">

          {/* Full Name */}
          <input
            type="text"
            placeholder="Full Name"
            className="w-full border rounded-lg p-3"
            value={full_name}
            onChange={(e) => setFullName(e.target.value)}
            required
            minLength={2}
            maxLength={100}
          />

          {/* Email */}
          <input
            type="email"
            placeholder="Email Address"
            className="w-full border rounded-lg p-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {/* Password */}
          <input
            type="password"
            placeholder="Password"
            className="w-full border rounded-lg p-3"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={72}
            required
          />

          {/* Account Role */}
          <select
            className="w-full border rounded-lg p-3"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="customer">Customer</option>
            <option value="provider">Service Provider</option>
            <option value="admin">Admin (Invitation Required)</option>
          </select>

          {/* Admin Invitation PIN */}
          {role === "admin" && (
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">
                Owner Invitation PIN
              </label>

              <input
                type="text"
                placeholder="Enter your invitation PIN"
                className="w-full border rounded-lg p-3"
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

              <p className="text-xs text-gray-500">
                Ask the HomeAI Owner for a valid, unused invitation PIN.
              </p>
            </div>
          )}

          {/* Signup Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Signup"}
          </button>

        </form>

        <p className="text-center mt-6">
          Already have an account?
          <Link to="/login" className="text-blue-600 ml-2">
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}
