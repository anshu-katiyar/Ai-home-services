
import { useState } from "react";
import { loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await loginUser({ email, password });

      login(
        res.data.access_token,
        res.data.role,
        res.data.email,
        res.data.full_name
      );

      alert("Login Successful");

      if (res.data.role === "customer") navigate("/customer");
      else if (res.data.role === "provider") navigate("/provider-dashboard");
      else if (["admin", "owner"].includes(res.data.role)) navigate("/admin");
      else navigate("/");
    } catch (err) {
      alert(err.response?.data?.detail || "Login Failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10 transition-colors duration-300 dark:bg-slate-950">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-xl transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">
            Welcome Back
          </h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Login to continue to HomeAI
          </p>
        </div>

        <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
          Email Address
        </label>

        <input
          type="email"
          placeholder="Enter your email"
          required
          autoComplete="email"
          className="mb-5 w-full rounded-xl border border-gray-300 bg-white p-3.5 text-gray-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-300">
          Password
        </label>

        <input
          type="password"
          placeholder="Enter your password"
          required
          autoComplete="current-password"
          className="mb-2 w-full rounded-xl border border-gray-300 bg-white p-3.5 text-gray-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="mb-6 text-right">
          <button
            type="button"
            onClick={() => navigate("/forgot-password")}
            className="text-sm font-semibold text-green-600 transition hover:text-green-700 hover:underline dark:text-green-400 dark:hover:text-green-300"
          >
            Forgot Password?
          </button>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-green-600 p-3.5 font-semibold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-700 active:scale-[0.98]"
        >
          Login
        </button>

        <p className="mt-6 text-center text-sm text-gray-500 dark:text-slate-400">
          Secure login powered by HomeAI
        </p>
      </form>
    </div>
  );
}
