import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    FaArrowLeft,
    FaCalendarAlt,
    FaCheckCircle,
    FaClock,
    FaMapMarkerAlt,
    FaShieldAlt,
    FaUser,
    FaWrench
} from "react-icons/fa";
import PaymentButton from "../components/PaymentButton";
import { createBooking } from "../services/bookingService";

export default function Payment() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const [bookingStarted, setBookingStarted] = useState(false);

    const service = state?.service;
    const booking = state?.booking;
    const provider = state?.provider;

    if (!service || !booking || !provider) {
        return (
            <main className="flex min-h-[80vh] items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 dark:bg-slate-950 dark:text-white">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-2xl dark:bg-amber-950/30">
                        ⚠️
                    </div>
                    <h1 className="mt-5 text-2xl font-black">Checkout details unavailable</h1>
                    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        Please return to the booking page and select your service, professional, location and schedule again.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate("/services")}
                        className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                    >
                        Browse Services
                    </button>
                </div>
            </main>
        );
    }

    const amount = Number(service.price || 0);

    const prepareBooking = async () => {
        if (bookingStarted) return null;
        setBookingStarted(true);

        try {
            const response = await createBooking(booking);
            return response?.data?.booking_id || null;
        } catch (error) {
            setBookingStarted(false);
            throw error;
        }
    };

    const handlePaymentSuccess = () => {
        navigate("/my-bookings", { replace: true });
    };

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 transition-colors dark:bg-slate-950 dark:text-white sm:px-6 lg:py-12">
            <div className="mx-auto max-w-5xl">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                >
                    <FaArrowLeft />
                    Back to booking
                </button>

                <div className="mb-8">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
                        HomeAI Secure Checkout
                    </p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                        Review & complete payment
                    </h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Check your booking details before proceeding to Razorpay.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                    <section className="space-y-5">
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                                    <FaWrench />
                                </div>
                                <div>
                                    <h2 className="font-bold">Service details</h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">Your selected HomeAI service</p>
                                </div>
                            </div>
                            <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <h3 className="text-xl font-extrabold">{service.name}</h3>
                                    <span className="mt-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                        {service.category}
                                    </span>
                                </div>
                                <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                                    ₹{amount.toLocaleString("en-IN")}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                            <h2 className="font-bold">Professional & schedule</h2>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div className="flex items-start gap-3">
                                    <FaUser className="mt-1 text-blue-500" />
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Selected professional</p>
                                        <p className="mt-1 font-semibold">{provider.provider_name || "Selected provider"}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <FaCalendarAlt className="mt-1 text-blue-500" />
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Booking date</p>
                                        <p className="mt-1 font-semibold">{booking.booking_date}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <FaClock className="mt-1 text-blue-500" />
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Preferred time</p>
                                        <p className="mt-1 font-semibold">{booking.booking_time}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <FaCheckCircle className="mt-1 text-emerald-500" />
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Payment method</p>
                                        <p className="mt-1 font-semibold">Online • Razorpay</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                            <div className="flex items-center gap-3">
                                <FaMapMarkerAlt className="text-blue-500" />
                                <h2 className="font-bold">Service address</h2>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                {booking.address}
                            </p>
                        </div>
                    </section>

                    <aside>
                        <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Payment summary
                            </p>
                            <div className="mt-5 flex justify-between gap-4 text-sm">
                                <span className="text-slate-500 dark:text-slate-400">{service.name}</span>
                                <span className="font-semibold">₹{amount.toLocaleString("en-IN")}</span>
                            </div>
                            <div className="my-5 h-px bg-slate-100 dark:bg-slate-800" />
                            <div className="flex items-center justify-between">
                                <span className="font-bold">Total payable</span>
                                <span className="text-3xl font-black text-slate-900 dark:text-white">
                                    ₹{amount.toLocaleString("en-IN")}
                                </span>
                            </div>

                            <div className="mt-6 rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                                <div className="flex items-start gap-3">
                                    <FaShieldAlt className="mt-1 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    <div>
                                        <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Secure payment</p>
                                        <p className="mt-1 text-xs leading-5 text-emerald-700 dark:text-emerald-400">
                                            Payment is handled by Razorpay. HomeAI verifies the payment with its backend before confirming your booking.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6">
                                <PaymentButton
                                    validate={() => amount > 0}
                                    prepareBooking={prepareBooking}
                                    onSuccess={handlePaymentSuccess}
                                />
                            </div>

                            <p className="mt-4 text-center text-xs leading-5 text-slate-400 dark:text-slate-500">
                                Do not refresh or close the page while payment is being processed.
                            </p>
                        </div>
                    </aside>
                </div>
            </div>
        </main>
    );
}
