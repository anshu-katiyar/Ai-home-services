import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    FaArrowLeft,
    FaHeadset,
    FaPaperPlane,
    FaTicketAlt
} from "react-icons/fa";
import {
    createSupportTicket,
    getMySupportTickets
} from "../services/supportService";

export default function HelpSupport() {
    const [form, setForm] = useState({
        subject: "",
        category: "Account",
        message: ""
    });

    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadTickets = async () => {
        try {
            const data = await getMySupportTickets();
            setTickets(data);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to load support tickets."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTickets();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage("");
        setError("");

        try {
            const result = await createSupportTicket(form);

            setMessage(
                `Ticket submitted successfully. Ticket ID: ${result.ticket_id}`
            );

            setForm({
                subject: "",
                category: "Account",
                message: ""
            });

            await loadTickets();
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to submit support ticket."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const fieldClass =
        "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400";

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto max-w-4xl">
                <Link
                    to="/profile"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600 transition hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                    <FaArrowLeft /> Back to My Account
                </Link>

                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                    Help &amp; Support
                </h1>

                <p className="mb-8 mt-2 text-slate-500 dark:text-slate-400">
                    Submit your issue and track your HomeAI support requests.
                </p>

                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-5 flex items-center gap-3">
                        <FaHeadset className="text-2xl text-blue-600 dark:text-blue-400" />
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            Submit a Support Request
                        </h2>
                    </div>

                    {message && (
                        <p className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900/70 dark:bg-green-950/40 dark:text-green-300">
                            {message}
                        </p>
                    )}

                    {error && (
                        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
                            {error}
                        </p>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                                Subject
                            </label>
                            <input
                                type="text"
                                required
                                minLength={5}
                                maxLength={120}
                                value={form.subject}
                                onChange={(e) =>
                                    setForm({ ...form, subject: e.target.value })
                                }
                                placeholder="Enter your issue"
                                className={fieldClass}
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                                Category
                            </label>
                            <select
                                value={form.category}
                                onChange={(e) =>
                                    setForm({ ...form, category: e.target.value })
                                }
                                className={fieldClass}
                            >
                                <option>Account</option>
                                <option>Booking</option>
                                <option>Payment</option>
                                <option>Provider</option>
                                <option>Technical Issue</option>
                                <option>Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                                Describe Your Issue
                            </label>
                            <textarea
                                required
                                minLength={10}
                                maxLength={2000}
                                rows={5}
                                value={form.message}
                                onChange={(e) =>
                                    setForm({ ...form, message: e.target.value })
                                }
                                placeholder="Explain your problem..."
                                className={`${fieldClass} resize-y`}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <FaPaperPlane />
                            {submitting ? "Submitting..." : "Submit Ticket"}
                        </button>
                    </form>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-5 flex items-center gap-3">
                        <FaTicketAlt className="text-xl text-blue-600 dark:text-blue-400" />
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            My Support Tickets
                        </h2>
                    </div>

                    {loading ? (
                        <p className="text-slate-500 dark:text-slate-400">
                            Loading tickets...
                        </p>
                    ) : tickets.length === 0 ? (
                        <p className="text-slate-500 dark:text-slate-400">
                            You have not submitted any support tickets.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {tickets.map((ticket) => (
                                <div
                                    key={ticket.id}
                                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-bold text-slate-800 dark:text-slate-100">
                                            {ticket.subject}
                                        </h3>

                                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                            {ticket.status}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                        Category: {ticket.category}
                                    </p>

                                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                                        {ticket.message}
                                    </p>

                                    {ticket.admin_reply && (
                                        <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900/70 dark:bg-green-950/30">
                                            <p className="text-xs font-bold text-green-700 dark:text-green-400">
                                                Admin Reply
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap text-sm text-green-800 dark:text-green-300">
                                                {ticket.admin_reply}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
