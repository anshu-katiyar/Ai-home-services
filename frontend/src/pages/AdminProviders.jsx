
import { useEffect, useState } from "react";
import api from "../services/api";

export default function AdminProviders() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchProviders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/providers/pending");
      setProviders(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Pending providers could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleDecision = async (providerId, decision) => {
    const action = decision === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this provider?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(providerId);
      setError("");
      setMessage("");

      await api.put(
        `/admin/providers/${providerId}/${action}`
      );

      setMessage(
        decision === "approve"
          ? "Provider approved successfully."
          : "Provider rejected successfully."
      );

      await fetchProviders();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          `Unable to ${action} provider.`
      );
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 text-center text-gray-600 dark:bg-slate-950 dark:text-slate-300">
        Loading provider applications...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Provider Management
            </h1>

            <p className="mt-2 text-gray-600 dark:text-slate-400">
              Review and manage HomeAI service provider applications.
            </p>
          </div>

          <button
            onClick={fetchProviders}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}

            {error.toLowerCase().includes("admin") && (
              <p className="mt-2 text-sm">
                Please sign in with an authorized admin account.
              </p>
            )}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {message}
          </div>
        )}

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Pending applications
          </p>

          <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            {providers.length}
          </p>
        </div>

        {providers.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-slate-100">
              No pending applications
            </h2>

            <p className="mt-2 text-gray-500 dark:text-slate-400">
              New provider applications will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {providers.map((provider) => (
              <div
                key={provider.id}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {provider.full_name}
                  </h2>

                  <p className="mt-1 break-all text-sm text-gray-500 dark:text-slate-400">
                    {provider.email}
                  </p>
                </div>

                <div className="mb-4">
                  <p className="mb-2 text-sm font-semibold text-gray-700 dark:text-slate-300">
                    Service Categories
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {provider.service_categories?.length ? (
                      provider.service_categories.map((category) => (
                        <span
                          key={category}
                          className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          {category}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-slate-500">
                        No categories added
                      </span>
                    )}
                  </div>
                </div>

                <div className="mb-4">
                  <p className="mb-2 text-sm font-semibold text-gray-700 dark:text-slate-300">
                    Skills
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {provider.skills?.length ? (
                      provider.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-slate-500">
                        No skills added
                      </span>
                    )}
                  </div>
                </div>

                <div className="mb-5">
                  <p className="text-sm text-gray-600 dark:text-slate-400">
                    Experience:{" "}
                    <strong className="text-gray-900 dark:text-slate-200">
                      {provider.experience_years ?? 0} years
                    </strong>
                  </p>

                  <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
                    Profile completed:{" "}
                    <strong className="text-gray-900 dark:text-slate-200">
                      {provider.profile_completed ? "Yes" : "No"}
                    </strong>
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    disabled={
                      processingId === provider.id ||
                      !provider.profile_completed ||
                      !provider.service_categories?.length ||
                      !provider.skills?.length
                    }
                    onClick={() =>
                      handleDecision(provider.id, "approve")
                    }
                    className="flex-1 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {processingId === provider.id
                      ? "Processing..."
                      : "Approve"}
                  </button>

                  <button
                    disabled={processingId === provider.id}
                    onClick={() =>
                      handleDecision(provider.id, "reject")
                    }
                    className="flex-1 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
