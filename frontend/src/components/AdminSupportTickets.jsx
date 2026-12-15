
import { useEffect, useState } from "react";
import api from "../services/api";

const statusStyles = {
    open: "bg-amber-100 text-amber-800",
    in_progress: "bg-blue-100 text-blue-800",
    resolved: "bg-emerald-100 text-emerald-800"
};

const formatStatus = (status) => {
    const labels = {
        open: "Open",
        in_progress: "In Progress",
        resolved: "Resolved"
    };

    return labels[status] || status || "Open";
};

export default function AdminSupportTickets() {
    const [tickets, setTickets] = useState([]);
    const [replies, setReplies] = useState({});
    const [statuses, setStatuses] = useState({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState("");

    const loadTickets = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/support/admin/tickets");
            const data = Array.isArray(response.data)
                ? response.data
                : [];

            setTickets(data);

            setStatuses((previous) => {
                const next = { ...previous };

                data.forEach((ticket) => {
                    if (!next[ticket.id]) {
                        next[ticket.id] = ticket.status || "open";
                    }
                });

                return next;
            });
        } catch (err) {
            console.error("Support tickets loading failed:", err);
            setError(
                err.response?.data?.detail ||
                "Unable to load support tickets."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTickets();
    }, []);

    const handleReply = async (ticket) => {
        const reply = (replies[ticket.id] || "").trim();
        const status = statuses[ticket.id] || ticket.status || "open";

        if (reply.length < 2) {
            alert("Please enter a reply of at least 2 characters.");
            return;
        }

        setSavingId(ticket.id);

        try {
            await api.put(`/support/admin/tickets/${ticket.id}`, {
                admin_reply: reply,
                status
            });

            alert("Ticket updated successfully.");

            setReplies((previous) => ({
                ...previous,
                [ticket.id]: ""
            }));

            await loadTickets();
        } catch (err) {
            alert(
                err.response?.data?.detail ||
                "Unable to update ticket."
            );
        } finally {
            setSavingId(null);
        }
    };

    return (
        <section className="mb-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">
                        Support Tickets
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Review complaints and respond to customers and providers.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-700">
                        {tickets.length} Tickets
                    </span>

                    <button
                        type="button"
                        onClick={loadTickets}
                        disabled={loading}
                        className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {error && (
                <div className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="p-8 text-center text-gray-500">
                    Loading support tickets...
                </p>
            ) : tickets.length === 0 ? (
                <div className="p-10 text-center">
                    <div className="text-4xl">📩</div>
                    <h3 className="mt-3 font-bold text-gray-800">
                        No support tickets yet
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        New customer and provider requests will appear here.
                    </p>
                </div>
            ) : (
                <div className="space-y-5 p-5">
                    {tickets.map((ticket) => (
                        <article
                            key={ticket.id}
                            className="rounded-xl border border-gray-200 p-4 sm:p-5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="font-bold text-slate-900">
                                        {ticket.subject}
                                    </h3>

                                    <p className="mt-1 break-all text-sm text-gray-500">
                                        {ticket.user_email}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                        {ticket.user_role || "User"} · {ticket.category}
                                    </p>
                                </div>

                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                                        statusStyles[ticket.status] ||
                                        "bg-gray-100 text-gray-700"
                                    }`}
                                >
                                    {formatStatus(ticket.status)}
                                </span>
                            </div>

                            <div className="mt-4 rounded-lg bg-slate-50 p-4">
                                <p className="whitespace-pre-wrap text-sm text-gray-700">
                                    {ticket.message}
                                </p>
                            </div>

                            <p className="mt-2 text-xs text-gray-400">
                                Ticket ID: {ticket.id}
                            </p>

                            {ticket.admin_reply && (
                                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4">
                                    <p className="text-xs font-bold uppercase text-green-800">
                                        Previous Admin Reply
                                    </p>
                                    <p className="mt-2 whitespace-pre-wrap text-sm text-green-900">
                                        {ticket.admin_reply}
                                    </p>
                                </div>
                            )}

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                                        Update Status
                                    </label>

                                    <select
                                        value={
                                            statuses[ticket.id] ||
                                            ticket.status ||
                                            "open"
                                        }
                                        onChange={(event) =>
                                            setStatuses((previous) => ({
                                                ...previous,
                                                [ticket.id]: event.target.value
                                            }))
                                        }
                                        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                                    >
                                        <option value="open">Open</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="resolved">Resolved</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                                        Admin Reply
                                    </label>

                                    <textarea
                                        rows={3}
                                        value={replies[ticket.id] || ""}
                                        onChange={(event) =>
                                            setReplies((previous) => ({
                                                ...previous,
                                                [ticket.id]: event.target.value
                                            }))
                                        }
                                        placeholder="Write your response..."
                                        maxLength={2000}
                                        className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleReply(ticket)}
                                disabled={savingId === ticket.id}
                                className="mt-3 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {savingId === ticket.id
                                    ? "Saving..."
                                    : "Save Reply & Status"}
                            </button>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}
