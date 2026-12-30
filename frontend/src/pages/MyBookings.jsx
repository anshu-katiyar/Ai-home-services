import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaClock,
  FaMapMarkerAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaArrowRight,
  FaClipboardList,
  FaCreditCard,
  FaUserTie,
  FaStar,
  FaTools,
} from "react-icons/fa";

import { getBookings, cancelBooking, checkCallEligibility, } from "../services/bookingService";

import { createOrder, verifyPayment } from "../services/paymentService";

import ReviewForm from "../components/ReviewForm";

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const statusSteps = ["Pending", "Accepted", "On The Way", "Completed"];

function BookingProgress({ status }) {
  const currentIndex = statusSteps.indexOf(status);

  if (status === "Cancelled" || status === "Rejected") {
    return (
      <div className="mt-5 rounded-xl bg-red-50 dark:bg-red-950/30 p-4 text-sm font-semibold text-red-700 dark:text-red-300">
        <FaTimesCircle className="mr-2 inline" />
        {status === "Cancelled"
          ? "This booking has been cancelled."
          : "The provider rejected this booking."}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <h3 className="mb-4 text-sm font-bold text-slate-800 dark:text-slate-100">
        Service progress
      </h3>

      <div className="flex items-start">
        {statusSteps.map((step, index) => {
          const completed = currentIndex >= 0 && index <= currentIndex;

          return (
            <div key={step} className="relative flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${
                    completed
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {completed ? <FaCheckCircle /> : index + 1}
                </div>

                <span className="mt-2 text-center text-[10px] font-medium leading-4 text-slate-500 dark:text-slate-400 sm:text-xs">
                  {step}
                </span>
              </div>

              {index < statusSteps.length - 1 && (
                <div
                  className={`absolute left-[calc(50%+16px)] top-4 h-0.5 w-[calc(100%-32px)] ${
                    currentIndex > index ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [checkingCallId, setCheckingCallId] = useState(null);
const [callResults, setCallResults] = useState({});

  useEffect(() => {
    loadBookings(true);

    const intervalId = setInterval(() => {
      loadBookings(false);
    }, 10000);

    return () => clearInterval(intervalId);
  }, []);

  const loadBookings = async (showLoader = false) => {
    try {
      // Only show full-page loader when explicitly requested
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const res = await getBookings();

      setBookings(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("MY BOOKINGS ERROR:", err);

      setError("Unable to refresh your bookings. Please try again.");
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  const handleCancel = async (booking) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?",
    );

    if (!confirmed) return;

    try {
      setCancellingId(booking.id);

      const res = await cancelBooking(booking.id);

      alert(res.data.message || "Booking cancellation requested.");
      await loadBookings();
    } catch (err) {
      console.error("CANCEL BOOKING ERROR:", err);
      alert(err.response?.data?.detail || "Unable to cancel this booking.");
    } finally {
      setCancellingId(null);
    }
  };

  const handleCallCheck = async (booking) => {
  try {
    setCheckingCallId(booking.id);

    const response = await checkCallEligibility(booking.id);

    setCallResults((previous) => ({
      ...previous,
      [booking.id]: {
        available: response.data.call_available,
        message: response.data.message || response.data.reason,
      },
    }));
  } catch (err) {
    setCallResults((previous) => ({
      ...previous,
      [booking.id]: {
        available: false,
        message:
          err.response?.data?.detail ||
          "Unable to check call availability.",
      },
    }));
  } finally {
    setCheckingCallId(null);
  }
};

  const [payingId, setPayingId] = useState(null);

  const handlePayment = async (booking) => {
    try {
      setPayingId(booking.id);

      const loaded = await loadRazorpayScript();

      if (!loaded) {
        throw new Error("Unable to load Razorpay");
      }

      // Create order using booking ID
      const order = await createOrder(booking.id);

      if (!order?.order_id || !order?.key_id) {
        throw new Error("Invalid payment order response");
      }

      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "HomeAI",
        description: "Home service booking",
        order_id: order.order_id,

        handler: async (response) => {
          try {
            const result = await verifyPayment({
              booking_id: booking.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (result.payment_status !== "Paid") {
              throw new Error("Payment verification is pending");
            }

            alert("Payment verified successfully!");
            await loadBookings();
          } catch (error) {
            console.error("PAYMENT VERIFICATION ERROR:", error);

            alert(
              error.response?.data?.detail ||
                error.message ||
                "Payment verification failed. Please check your booking status.",
            );

            await loadBookings();
          } finally {
            setPayingId(null);
          }
        },

        modal: {
          ondismiss: () => setPayingId(null),
        },

        theme: {
          color: "#2563eb",
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", (response) => {
        console.error("PAYMENT FAILED:", response.error);

        alert(
          response.error?.description || "Payment failed. Please try again.",
        );

        setPayingId(null);
      });

      checkout.open();
    } catch (error) {
      console.error("PAYMENT ERROR:", error);

      alert(
        error.response?.data?.detail ||
          error.message ||
          "Unable to start payment.",
      );

      setPayingId(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-5 py-10">
        <div className="mx-auto max-w-6xl">
          <div className="h-10 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mt-8 h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />
          <div className="mt-5 h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <section className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Your HomeAI account
          </p>

          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                My Bookings
              </h1>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Manage bookings and follow your service progress.
              </p>
            </div>

            <button
              onClick={() => navigate("/services")}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              Book a Service <FaArrowRight />
            </button>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4">
              <FaClipboardList className="text-blue-600" />
              <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                {bookings.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total bookings</p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4">
              <FaTools className="text-emerald-600" />
              <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                {bookings.filter((b) => b.status === "Completed").length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
            </div>

            <div className="col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 sm:col-span-1">
              <FaClock className="text-amber-500" />
              <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                {
                  bookings.filter(
                    (b) =>
                      !["Completed", "Cancelled", "Rejected"].includes(
                        b.status,
                      ),
                  ).length
                }
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">In progress</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-6">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-5 text-sm text-red-700 dark:text-red-300">
            {error}
            <button
              onClick={() => loadBookings(true)}
              className="ml-3 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!error && bookings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-2xl text-blue-600">
              <FaClipboardList />
            </div>

            <h2 className="mt-5 text-xl font-black text-slate-900 dark:text-white">
              No bookings yet
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Your service bookings will appear here.
            </p>

            <button
              onClick={() => navigate("/services")}
              className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              Explore Services
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const service = booking.service || {};
              const status = booking.status || "Pending";

              const canCancel = ![
                "Completed",
                "Cancelled",
                "Rejected",
              ].includes(status);

              return (
                <article
                  key={booking.id}
                  className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm"
                >
                  <div className="flex flex-col gap-4 border-b border-slate-100 dark:border-slate-800 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                    <div>
                      <span className="inline-flex rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
                        {service.category || "Home Service"}
                      </span>

                      <h2 className="mt-3 text-xl font-black text-slate-900 dark:text-white">
                        {service.name || booking.service_name || "Home Service"}
                      </h2>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Booking ID: {booking.id}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-xs text-slate-400 dark:text-slate-500">Service price</p>
                      <p className="mt-1 text-2xl font-black text-blue-600">
                        ₹{service.price ?? booking.amount ?? "—"}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                          status === "Completed"
                            ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"
                            : status === "Cancelled" || status === "Rejected"
                              ? "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                              : "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                    <div className="flex gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600">
                        <FaCalendarAlt />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Booking date</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {booking.booking_date || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-300">
                        <FaClock />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Preferred time</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {booking.booking_time || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 sm:col-span-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600">
                        <FaMapMarkerAlt />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          Service address
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-200">
                          {booking.address || "Address not available"}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        <FaUserTie />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          Assigned professional
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {booking.provider_name || "Awaiting assignment"}
                        </p>
                        {booking.provider_email && (
                          <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                            {booking.provider_email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600">
                        <FaCreditCard />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Payment status</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {booking.payment_status || "Not available"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-5 sm:px-6">
                    <BookingProgress status={status} />

                    {booking.start_otp_display &&
  !booking.start_otp_verified &&
  ["Accepted", "On The Way"].includes(status) && (
    <div className="mt-5 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-5">
      <p className="text-sm font-bold text-blue-800 dark:text-blue-200">
        Your Service Start OTP
      </p>

      <p className="mt-2 text-3xl font-black tracking-[0.3em] text-blue-700 dark:text-blue-300">
        {booking.start_otp_display}
      </p>

      <p className="mt-2 text-xs text-blue-700 dark:text-blue-300">
        Share this OTP with your service professional only when they arrive
        and are ready to start the service.
      </p>
    </div>
  )}

                    <div className="mt-6 flex flex-wrap gap-3">

                      {booking.provider_id &&
  ["Accepted", "On The Way", "In Progress"].includes(status) && (
    <div className="w-full">
      <button
        type="button"
        onClick={() => handleCallCheck(booking)}
        disabled={checkingCallId === booking.id}
        className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {checkingCallId === booking.id
          ? "Checking..."
          : "📞 Check Call Availability"}
      </button>

      {callResults[booking.id] && (
        <p
          className={`mt-2 text-sm font-medium ${
            callResults[booking.id].available
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-amber-700 dark:text-amber-300"
          }`}
        >
          {callResults[booking.id].message}
        </p>
      )}
    </div>
  )}
                      {canCancel && (
                        <button
                          disabled={cancellingId === booking.id}
                          onClick={() => handleCancel(booking)}
                          className="rounded-xl border border-red-200 dark:border-red-800 px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 disabled:opacity-50"
                        >
                          {cancellingId === booking.id
                            ? "Cancelling..."
                            : "Cancel Booking"}
                        </button>
                      )}

                      {!["Cancelled", "Rejected", "Completed"].includes(
                        status,
                      ) &&
                        booking.payment_status !== "Paid" && (
                          <button
                            disabled={payingId === booking.id}
                            onClick={() => handlePayment(booking)}
                            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            <FaCreditCard />
                            {payingId === booking.id
                              ? "Processing..."
                              : "Pay Online"}
                          </button>
                        )}

                      {status === "Completed" && booking.provider_id && (
                        <button
                          onClick={() =>
                            document
                              .getElementById(`review-${booking.id}`)
                              ?.scrollIntoView({
                                behavior: "smooth",
                                block: "center",
                              })
                          }
                          className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-sm font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-100"
                        >
                          <FaStar />
                          Rate this service
                        </button>
                      )}
                    </div>

                    {status === "Completed" && (
                      <div id={`review-${booking.id}`} className="mt-5">
                        {booking.provider_id ? (
                          <ReviewForm
                            bookingId={booking.id}
                            providerId={booking.provider_id}
                          />
                        ) : (
                          <p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">
                            Provider details are unavailable for this booking,
                            so a review cannot be linked yet.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
