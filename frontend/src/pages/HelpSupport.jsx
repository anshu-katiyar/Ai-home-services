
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

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10">
            <div className="mx-auto max-w-4xl">

                <Link
                    to="/profile"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600"
                >
                    <FaArrowLeft /> Back to My Account
                </Link>

                <h1 className="text-3xl font-bold text-slate-900">
                    Help & Support
                </h1>

                <p className="mb-8 mt-2 text-slate-500">
                    Submit your issue and track your HomeAI support requests.
                </p>

                <div className="mb-6 rounded-2xl border bg-white p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <FaHeadset className="text-2xl text-blue-600" />
                        <h2 className="text-xl font-bold">Submit a Support Request</h2>
                    </div>

                    {message && (
                        <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                            {message}
                        </p>
                    )}

                    {error && (
                        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-semibold">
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
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold">
                                Category
                            </label>
                            <select
                                value={form.category}
                                onChange={(e) =>
                                    setForm({ ...form, category: e.target.value })
                                }
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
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
                            <label className="mb-2 block text-sm font-semibold">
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
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            <FaPaperPlane />
                            {submitting ? "Submitting..." : "Submit Ticket"}
                        </button>
                    </form>
                </div>

                <div className="rounded-2xl border bg-white p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <FaTicketAlt className="text-xl text-blue-600" />
                        <h2 className="text-xl font-bold">My Support Tickets</h2>
                    </div>

                    {loading ? (
                        <p className="text-slate-500">Loading tickets...</p>
                    ) : tickets.length === 0 ? (
                        <p className="text-slate-500">
                            You have not submitted any support tickets.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {tickets.map((ticket) => (
                                <div
                                    key={ticket.id}
                                    className="rounded-xl border border-slate-200 p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-bold text-slate-800">
                                            {ticket.subject}
                                        </h3>

                                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                                            {ticket.status}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-sm text-slate-500">
                                        Category: {ticket.category}
                                    </p>

                                    <p className="mt-2 text-sm text-slate-700">
                                        {ticket.message}
                                    </p>

                                    {ticket.admin_reply && (
                                        <div className="mt-3 rounded-lg bg-green-50 p-3">
                                            <p className="text-xs font-bold text-green-700">
                                                Admin Reply
                                            </p>
                                            <p className="mt-1 text-sm text-green-800">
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
