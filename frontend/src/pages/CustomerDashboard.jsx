
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
    getBookings,
    cancelBooking
} from "../services/bookingService";

const filters = [
    "All",
    "Pending",
    "Confirmed",
    "Completed",
    "Cancelled"
];

const formatDate = (value) => {
    if (!value) return "Date not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const statusColor = (status) => {
    const value = (status || "").toLowerCase();

    if (value === "completed")
        return "bg-green-100 text-green-700";

    if (value === "cancelled" || value === "rejected")
        return "bg-red-100 text-red-700";

    if (value === "confirmed" || value === "accepted")
        return "bg-blue-100 text-blue-700";

    return "bg-amber-100 text-amber-700";
};

export default function CustomerDashboard() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeFilter, setActiveFilter] = useState("All");
    const [cancellingId, setCancellingId] = useState(null);

    const loadBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getBookings();

            setBookings(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            console.error("Customer bookings error:", err);
            setError(
                err.response?.data?.detail ||
                "Unable to load your bookings. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBookings();
    }, []);

    const counts = useMemo(() => {
        const total = bookings.length;

        const pending = bookings.filter(
            (b) => (b.status || "").toLowerCase() === "pending"
        ).length;

        const confirmed = bookings.filter(
            (b) =>
                ["confirmed", "accepted", "in progress"].includes(
                    (b.status || "").toLowerCase()
                )
        ).length;

        const completed = bookings.filter(
            (b) => (b.status || "").toLowerCase() === "completed"
        ).length;

        const cancelled = bookings.filter(
            (b) =>
                ["cancelled", "rejected"].includes(
                    (b.status || "").toLowerCase()
                )
        ).length;

        return { total, pending, confirmed, completed, cancelled };
    }, [bookings]);

    const filteredBookings = useMemo(() => {
        if (activeFilter === "All") return bookings;

        return bookings.filter((booking) => {
            const status = (booking.status || "").toLowerCase();

            if (activeFilter === "Confirmed") {
                return ["confirmed", "accepted", "in progress"].includes(status);
            }

            if (activeFilter === "Cancelled") {
                return ["cancelled", "rejected"].includes(status);
            }

            return status === activeFilter.toLowerCase();
        });
    }, [bookings, activeFilter]);

    const handleCancel = async (bookingId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            setCancellingId(bookingId);
            await cancelBooking(bookingId);
            await loadBookings();
        } catch (err) {
            alert(
                err.response?.data?.detail ||
                "Unable to cancel this booking."
            );
        } finally {
            setCancellingId(null);
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 transition-colors duration-300 dark:bg-slate-950 sm:px-8">

            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            HomeAI / My Account
                        </p>

                        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
                            Customer Dashboard
                        </h1>

                        <p className="mt-2 text-slate-500 dark:text-slate-400">
                            Manage and track all your home service bookings.
                        </p>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="rounded-xl border border-red-200 bg-white px-5 py-2.5 font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                        Logout
                    </button>
                </div>

                {/* Statistics */}
                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                    {[
                        {
                            label: "Total Bookings",
                            value: counts.total,
                            color: "text-slate-900 dark:text-white"
                        },
                        {
                            label: "Pending",
                            value: counts.pending,
                            color: "text-amber-600"
                        },
                        {
                            label: "Confirmed",
                            value: counts.confirmed,
                            color: "text-blue-600"
                        },
                        {
                            label: "Completed",
                            value: counts.completed,
                            color: "text-green-600"
                        },
                        {
                            label: "Cancelled",
                            value: counts.cancelled,
                            color: "text-red-600"
                        }
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                        >
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                {item.label}
                            </p>

                            <h2 className={`mt-3 text-3xl font-bold ${item.color}`}>
                                {item.value}
                            </h2>
                        </div>
                    ))}

                </div>

                {/* Bookings */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">

                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                My Bookings
                            </h2>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                View your service booking history.
                            </p>
                        </div>

                        <button
                            onClick={() => navigate("/services")}
                            className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700"
                        >
                            + Book a Service
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="mb-6 flex flex-wrap gap-2">
                        {filters.map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setActiveFilter(filter)}
                                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                    activeFilter === filter
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>

                    {/* Loading */}
                    {loading && (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">
                            Loading your bookings...
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="rounded-xl bg-red-50 p-5 text-center text-red-600 dark:bg-red-950/30 dark:text-red-400">
                            {error}

                            <button
                                onClick={loadBookings}
                                className="ml-3 font-bold underline"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Empty */}
                    {!loading && !error && filteredBookings.length === 0 && (
                        <div className="py-16 text-center">
                            <div className="mb-4 text-5xl">📋</div>

                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                                No bookings found
                            </h3>

                            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                Your bookings will appear here once you book a service.
                            </p>
                        </div>
                    )}

                    {/* Booking Cards */}
                    {!loading && !error && (
                        <div className="space-y-4">

                            {filteredBookings.map((booking) => {
                                const status = booking.status || "Pending";

                                const canCancel = ![
                                    "completed",
                                    "cancelled",
                                    "rejected"
                                ].includes(status.toLowerCase());

                                return (
                                    <div
                                        key={booking.id}
                                        className="rounded-2xl border border-slate-200 p-5 transition hover:border-blue-200 hover:shadow-sm dark:border-slate-700 dark:hover:border-blue-800"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-4">

                                            <div>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                                    {booking.service_name ||
                                                        booking.service?.name ||
                                                        "Home Service"}
                                                </h3>

                                                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                                                    Booking ID: {booking.id}
                                                </p>
                                            </div>

                                            <span
                                                className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusColor(status)}`}
                                            >
                                                {status}
                                            </span>

                                        </div>

                                        <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">

                                            <div>
                                                <p className="text-slate-400 dark:text-slate-500">Booking Date</p>
                                                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                                                    {formatDate(booking.booking_date)}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-slate-400 dark:text-slate-500">Booking Time</p>
                                                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                                                    {booking.booking_time || "Not available"}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-slate-400 dark:text-slate-500">Amount</p>
                                                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                                                    {booking.amount != null
                                                        ? `₹${booking.amount}`
                                                        : "Not available"}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-slate-400 dark:text-slate-500">Payment</p>
                                                <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                                                    {booking.payment_status || "Pending"}
                                                </p>
                                            </div>

                                        </div>

                                        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700">
                                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                                Service Address
                                            </p>

                                            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                                                {booking.address || "Address not available"}
                                            </p>
                                        </div>

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                Provider:{" "}
                                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                    {booking.provider_name || "Waiting for provider"}
                                                </span>
                                            </p>

                                            {canCancel && (
                                                <button
                                                    onClick={() => handleCancel(booking.id)}
                                                    disabled={cancellingId === booking.id}
                                                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
                                                >
                                                    {cancellingId === booking.id
                                                        ? "Cancelling..."
                                                        : "Cancel Booking"}
                                                </button>
                                            )}

                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
