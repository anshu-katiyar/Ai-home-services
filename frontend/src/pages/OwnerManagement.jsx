import { useEffect, useState } from "react";
import {
  createAdminInvitation,
  getAdminAccounts,
  revokeAdminAccess
} from "../services/ownerService";

export default function OwnerManagement() {
  const [email, setEmail] = useState("");
  const [admins, setAdmins] = useState([]);
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdmins = async () => {
    try {
      setError("");
      const data = await getAdminAccounts();
      setAdmins(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load Admin accounts."
      );
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleInvitation = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setInvitation(null);
    setError("");

    try {
      const result = await createAdminInvitation(email.trim());
      setInvitation(result);
      setEmail("");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Invitation creation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (adminEmail) => {
    const confirmed = window.confirm(
      `Revoke Admin access for ${adminEmail}?`
    );

    if (!confirmed) return;

    try {
      await revokeAdminAccess(adminEmail);
      alert("Admin access revoked successfully.");
      await loadAdmins();
    } catch (err) {
      alert(
        err.response?.data?.detail || "Unable to revoke Admin access."
      );
    }
  };

  const copyPin = async () => {
    if (!invitation?.invitation_pin) return;

    try {
      await navigator.clipboard.writeText(invitation.invitation_pin);
      alert("Invitation PIN copied.");
    } catch {
      alert("Copy failed. Please copy the PIN manually.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <main className="mx-auto max-w-6xl p-4 sm:p-8">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            HomeAI Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            Owner Management
          </h1>
          <p className="mt-2 text-gray-500 dark:text-slate-400">
            Invite administrators and control Admin access.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Create Admin Invitation
          </h2>

          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
            Generate a unique PIN for a specific email address.
            The PIN expires after 15 minutes and can only be used once.
          </p>

          <form onSubmit={handleInvitation} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter new Admin email"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white p-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Generating..." : "Generate PIN"}
            </button>
          </form>

          {invitation && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5 dark:border-green-900/60 dark:bg-green-950/30">
              <p className="font-bold text-green-800 dark:text-green-300">
                Invitation Created Successfully
              </p>

              <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                Email: {invitation.email}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <code className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xl font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                  {invitation.invitation_pin}
                </code>

                <button
                  type="button"
                  onClick={copyPin}
                  className="rounded-lg bg-green-700 px-4 py-3 font-semibold text-white transition hover:bg-green-800"
                >
                  Copy PIN
                </button>
              </div>

              <p className="mt-3 text-sm text-green-800 dark:text-green-300">
                Expires in 15 minutes. Single use only.
              </p>

              <p className="mt-2 text-xs text-red-700 dark:text-red-300">
                Share this PIN securely with the invited person.
                It will not be displayed again.
              </p>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Admin Accounts
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {admins.length} active Admin account(s)
              </p>
            </div>

            <button
              onClick={loadAdmins}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Refresh
            </button>
          </div>

          {pageLoading ? (
            <p className="p-8 text-gray-500 dark:text-slate-400">Loading Admin accounts...</p>
          ) : admins.length === 0 ? (
            <p className="p-8 text-center text-gray-500 dark:text-slate-400">
              No Admin accounts found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {admins.map((admin) => (
                    <tr key={admin.id} className="text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60">
                      <td className="p-4 font-semibold text-slate-900 dark:text-white">
                        {admin.full_name || "Admin"}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">{admin.email}</td>
                      <td className="p-4">
                        <button
                          onClick={() => handleRevoke(admin.email)}
                          className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700"
                        >
                          Revoke Access
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
