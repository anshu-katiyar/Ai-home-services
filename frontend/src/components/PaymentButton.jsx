
import { createOrder, verifyPayment } from "../services/paymentService";

export default function PaymentButton({
    validate,
    prepareBooking,
    onSuccess
}) {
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

    const handlePayment = async () => {
        try {
            if (validate && !validate()) return;

            const loaded = await loadRazorpayScript();

            if (!loaded) {
                throw new Error("Razorpay SDK failed to load");
            }

            // Step 1: Create pending booking
            const bookingId = await prepareBooking();

            if (!bookingId) {
                throw new Error("Booking could not be created");
            }

            // Step 2: Create Razorpay order
            const order = await createOrder(bookingId);

            if (!order?.order_id || !order?.key_id) {
                throw new Error("Invalid Razorpay order response");
            }

            const options = {
                key: order.key_id,
                amount: order.amount,
                currency: order.currency || "INR",
                name: "HomeAI",
                description: "Home Service Booking",
                order_id: order.order_id,

                handler: async (response) => {
                    try {
                        // Step 3: Verify payment on backend
                        const result = await verifyPayment({
                            booking_id: bookingId,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });

                        if (result.payment_status !== "Paid") {
                            throw new Error("Payment verification is pending");
                        }

                        alert("Payment verified! Booking confirmed.");

                        if (onSuccess) {
                            onSuccess(result);
                        }

                    } catch (error) {
                        console.error("VERIFICATION ERROR:", error);

                        alert(
                            error.response?.data?.detail ||
                            error.message ||
                            "Payment verification failed. Please contact support."
                        );
                    }
                },

                prefill: {
                    name: localStorage.getItem("fullName") || "",
                    email: localStorage.getItem("email") || ""
                },

                theme: {
                    color: "#2563eb"
                }
            };

            const checkout = new window.Razorpay(options);

            checkout.on("payment.failed", (response) => {
                console.error("PAYMENT FAILED:", response.error);

                alert(
                    response.error?.description ||
                    "Payment failed. Please try again."
                );
            });

            checkout.open();

        } catch (error) {
            console.error("PAYMENT ERROR:", error);

            alert(
                error.response?.data?.detail ||
                error.message ||
                "Unable to start payment"
            );
        }
    };

    return (
        <button
            type="button"
            onClick={handlePayment}
            className="w-full rounded-lg bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700"
        >
            Pay Securely
        </button>
    );
}
