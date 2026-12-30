import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaBriefcase, FaCheckCircle, FaEye, FaEyeSlash, FaPlus, FaTools, FaUserPlus } from "react-icons/fa";
import { signupUser, loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500";

function TagInput({ label, hint, items, setItems, placeholder, maxItems }) {
  const [value, setValue] = useState("");

  const addItems = () => {
    const incoming = value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    const next = [...new Set([...items, ...incoming])].slice(0, maxItems);
    setItems(next);
    setValue("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addItems();
    }
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label} <span className="text-xs font-normal text-slate-400">({items.length}/{maxItems})</span>
      </label>
      <div className="flex gap-2">
        <input
          className={inputClass}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={label}
        />
        <button
          type="button"
          onClick={addItems}
          disabled={!value.trim() || items.length >= maxItems}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FaPlus /> Add
        </button>
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint} Press Enter or use commas to add multiple.</p>
      {items.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              {item}
              <button
                type="button"
                onClick={() => setItems(items.filter((entry) => entry !== item))}
                aria-label={`Remove ${item}`}
                className="font-bold text-emerald-700 hover:text-red-500 dark:text-emerald-300"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProviderRegister() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    mobile_number: "",
    password: "",
    confirmPassword: "",
    experience_years: "0",
  });
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const email = form.email.trim().toLowerCase();
    const fullName = form.full_name.trim();
    const mobile = form.mobile_number.trim();

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!categories.length) {
      setError("Please add at least one service category.");
      return;
    }
    if (!skills.length) {
      setError("Please add at least one professional skill.");
      return;
    }

    setLoading(true);
    try {
      // Step 1: Create the provider account.
      await signupUser({
        full_name: fullName,
        email,
        mobile_number: mobile,
        password: form.password,
        role: "provider",
      });

      // Step 2: Sign in to obtain the bearer token required by provider-profile.
      const authResponse = await loginUser({ email, password: form.password });
      const authData = authResponse.data;

      login(
        authData.access_token,
        authData.role,
        authData.email,
        authData.full_name
      );

      // Step 3: Save professional details using the existing provider profile endpoint.
      try {
        await api.put(
          "/provider-profile/me",
          {
            service_categories: categories,
            skills,
            experience_years: Number(form.experience_years),
          },
          {
            headers: { Authorization: `Bearer ${authData.access_token}` },
          }
        );

        setNotice("Your provider account and professional profile have been created. Your profile is now waiting for admin approval.");
        navigate("/provider-dashboard", {
          replace: true,
          state: { registrationSuccess: true },
        });
      } catch (profileError) {
        const detail =
          profileError.response?.data?.detail ||
          "Your account was created, but professional details could not be saved.";
        setNotice(`${detail} Please complete your profile from the Provider Dashboard.`);
        navigate("/provider-dashboard", {
          replace: true,
          state: { registrationNotice: detail },
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Registration failed. Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/login"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <FaArrowLeft /> Back to Login
        </Link>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
          <div className="bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 px-6 py-8 text-white sm:px-10">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-xl">
              <FaUserPlus />
            </div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-100">Join the HomeAI network</p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Become a Service Provider</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50 sm:text-base">
              Create your account, tell customers what you do, and submit your profile for verification.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 p-6 sm:p-10">
            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300">
                {notice}
              </div>
            )}

            <section>
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"><FaUserPlus /></span>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">Account information</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Your login and contact details</p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="full_name" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Full name</label>
                  <input id="full_name" name="full_name" value={form.full_name} onChange={updateField} className={inputClass} placeholder="Enter your full name" autoComplete="name" required />
                </div>
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Email address</label>
                  <input id="email" name="email" type="email" value={form.email} onChange={updateField} className={inputClass} placeholder="you@example.com" autoComplete="email" required />
                </div>
                <div>
                  <label htmlFor="mobile_number" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Mobile number</label>
                  <input id="mobile_number" name="mobile_number" type="tel" inputMode="numeric" maxLength={10} value={form.mobile_number} onChange={(event) => setForm((current) => ({ ...current, mobile_number: event.target.value.replace(/\D/g, "").slice(0, 10) }))} className={inputClass} placeholder="10-digit mobile number" autoComplete="tel-national" required />
                </div>
                <div>
                  <label htmlFor="experience_years" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Experience (years)</label>
                  <input id="experience_years" name="experience_years" type="number" min="0" max="60" value={form.experience_years} onChange={updateField} className={inputClass} required />
                </div>
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Password</label>
                  <div className="relative">
                    <input id="password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={updateField} className={`${inputClass} pr-12`} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
                    <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-emerald-600 dark:text-slate-400">
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Confirm password</label>
                  <div className="relative">
                    <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={updateField} className={`${inputClass} pr-12`} placeholder="Re-enter your password" autoComplete="new-password" required />
                    <button type="button" onClick={() => setShowConfirmPassword((current) => !current)} aria-label={showConfirmPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-emerald-600 dark:text-slate-400">
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <div className="h-px bg-slate-200 dark:bg-slate-800" />

            <section className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400"><FaBriefcase /></span>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">Professional details</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Help customers understand your services</p>
                </div>
              </div>
              <TagInput
                label="Service categories"
                hint="Examples: plumbing, electrical, cleaning, appliance repair."
                items={categories}
                setItems={setCategories}
                placeholder="Type a service category"
                maxItems={20}
              />
              <TagInput
                label="Your skills"
                hint="Examples: pipe fitting, wiring, deep cleaning, AC servicing."
                items={skills}
                setItems={setSkills}
                placeholder="Type a professional skill"
                maxItems={30}
              />
            </section>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <FaCheckCircle className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-300">Verification required</p>
                  <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-200/80">
                    Your profile will be submitted for admin approval. You can receive customer bookings after your provider account is approved.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-4 font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading ? "Creating your provider account..." : <><FaTools /> Create Provider Account</>}
            </button>

            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              Already registered? <Link to="/login" className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">Sign in</Link>
            </p>
          </form>
        </div>
        <p className="mt-5 text-center text-xs text-slate-400">HomeAI · Trusted local services</p>
      </div>
    </main>
  );
}
