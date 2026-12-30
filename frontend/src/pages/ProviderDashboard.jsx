import { useEffect, useState } from "react";
import {
    getProviderBookings,
    acceptBooking,
    rejectBooking,
    onTheWayBooking,
    verifyStartOtp,
    completeBooking,
    updateProviderLocation
} from "../services/providerService";
import RatingCard from "../components/RatingCard";
import api from "../services/api";




export default function ProviderDashboard() {

    const [bookings, setBookings] = useState([]);

    const [otpInputs, setOtpInputs] = useState({});
// const [generatedOtps, setGeneratedOtps] = useState({});
const [otpLoading, setOtpLoading] = useState({});

const [checkingCallId, setCheckingCallId] = useState(null);
const [callResults, setCallResults] = useState({});

        const [profile, setProfile] = useState({
        full_name: "",
        email: "",
        service_categories: [],
        skills: [],
        experience_years: 0,
        is_available: false,
        verification_status: "pending",
        profile_completed: false
    });

    const [newSkill, setNewSkill] = useState("");
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [profileMessage, setProfileMessage] = useState("");

    useEffect(() => {
        loadBookings();
        loadProfile();

    const intervalId = setInterval(() => {
        loadBookings();
    }, 10000);

    return () => clearInterval(intervalId);
}, []);

    const loadBookings = async () => {

        try {

            const data = await getProviderBookings();

            setBookings(data);

        } catch (error) {

            console.log(error);

        }

    };

    const handleCallCheck = async (booking) => {
    try {
        setCheckingCallId(booking.id);

        const response = await api.get(
            `/bookings/${booking.id}/call-eligibility`
        );

        setCallResults((previous) => ({
            ...previous,
            [booking.id]: {
                available: response.data.call_available,
                message:
                    response.data.message ||
                    response.data.reason
            }
        }));

    } catch (error) {
        setCallResults((previous) => ({
            ...previous,
            [booking.id]: {
                available: false,
                message:
                    error.response?.data?.detail ||
                    "Unable to check call availability."
            }
        }));
    } finally {
        setCheckingCallId(null);
    }
};

       const loadProfile = async () => {
        try {
            setProfileLoading(true);
            setProfileError("");

            const response = await api.get("/provider-profile/me");

            setProfile({
                full_name: response.data.full_name || "",
                email: response.data.email || "",
                service_categories: response.data.service_categories || [],
                skills: response.data.skills || [],
                experience_years: response.data.experience_years ?? 0,
                is_available: response.data.is_available ?? false,
                verification_status: response.data.verification_status || "pending",
                profile_completed: response.data.profile_completed ?? false
            });
        } catch (error) {
            setProfileError(
                error.response?.data?.detail ||
                "Unable to load provider profile."
            );
        } finally {
            setProfileLoading(false);
        }
    }; 

      const toggleCategory = (category) => {
        setProfile((previous) => ({
            ...previous,
            service_categories: previous.service_categories.includes(category)
                ? previous.service_categories.filter(
                    (item) => item !== category
                )
                : [...previous.service_categories, category]
        }));
    };

    const addSkill = () => {
        const skill = newSkill.trim().toLowerCase();

        if (!skill) return;

        if (profile.skills.includes(skill)) {
            setProfileError("This skill already exists.");
            return;
        }

        if (profile.skills.length >= 30) {
            setProfileError("You can add up to 30 skills.");
            return;
        }

        setProfile((previous) => ({
            ...previous,
            skills: [...previous.skills, skill]
        }));

        setNewSkill("");
        setProfileError("");
    };

    const removeSkill = (skill) => {
        setProfile((previous) => ({
            ...previous,
            skills: previous.skills.filter(
                (item) => item !== skill
            )
        }));
    };

    const saveProfile = async (event) => {
        event.preventDefault();

        setProfileError("");
        setProfileMessage("");

        if (profile.service_categories.length === 0) {
            setProfileError("Select at least one service category.");
            return;
        }

        if (profile.skills.length === 0) {
            setProfileError("Add at least one skill.");
            return;
        }

        try {
            setProfileSaving(true);

            await api.put("/provider-profile/me", {
                service_categories: profile.service_categories,
                skills: profile.skills,
                experience_years: Number(profile.experience_years)
            });

            await loadProfile();

            setProfileMessage(
                "Profile saved. Please wait for admin approval."
            );
        } catch (error) {
            setProfileError(
                error.response?.data?.detail ||
                "Unable to save profile."
            );
        } finally {
            setProfileSaving(false);
        }
    };  


    const handleAccept = async (bookingId) => {

    try {

        await acceptBooking(bookingId);

        alert("Booking Accepted Successfully");

        loadBookings();

    } catch (error) {

        console.log(error);

        alert("Unable to accept booking");

    }

};



const handleReject = async (bookingId) => {

    try {

        await rejectBooking(bookingId);

        alert("Booking Rejected");

        loadBookings();

    } catch (error) {

        console.log(error);

        alert("Unable to reject booking");

    }

};

const handleOnTheWay = async (bookingId) => {

    try {

        await onTheWayBooking(bookingId);

        alert("Provider is on the way");

        loadBookings();

    } catch (error) {

        console.log(error);

        alert("Unable to update booking");

    }

};


const handleVerifyOtp = async (bookingId) => {
    const otp = otpInputs[bookingId] || "";

    if (!/^\d{6}$/.test(otp)) {
        alert("Please enter a valid 6-digit OTP");
        return;
    }

    try {
        setOtpLoading((prev) => ({
            ...prev,
            [bookingId]: true
        }));

        await verifyStartOtp(bookingId, otp);

        alert("OTP verified. Service is now In Progress.");

        setOtpInputs((prev) => ({
            ...prev,
            [bookingId]: ""
        }));

        await loadBookings();

    } catch (error) {
        console.error("VERIFY OTP ERROR:", error);

        alert(
            error.response?.data?.detail ||
            "OTP verification failed"
        );
    } finally {
        setOtpLoading((prev) => ({
            ...prev,
            [bookingId]: false
        }));
    }
};


const handleComplete = async (bookingId) => {

    try {

        await completeBooking(bookingId);

        alert("Service Completed Successfully");

        loadBookings();

    } catch (error) {

        console.log(error);

        alert("Unable to complete service");

    }

};

const handleNavigate = (booking) => {

    if (!booking.latitude || !booking.longitude) {

        alert("Customer location not available");

        return;

    }

    window.open(

        `https://www.google.com/maps/dir/?api=1&destination=${booking.latitude},${booking.longitude}`,

        "_blank"

    );

};


const startLiveTracking = (bookingId) => {

    if (!navigator.geolocation) {

        alert("Geolocation is not supported");

        return;

    }

    navigator.geolocation.watchPosition(

        async (position) => {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            console.log("Provider Location:", latitude, longitude);

            try {

                await updateProviderLocation(
                    bookingId,
                    latitude,
                    longitude
                );

            } catch (err) {

                console.log(err);

            }

        },

        (error) => {

            console.log(error);

        },

        {
            enableHighAccuracy: true
        }

    );

};

    return (

        <div className="mx-auto min-h-screen max-w-6xl bg-slate-50 p-4 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 sm:p-8">

            <h1 className="mb-8 text-4xl font-bold text-slate-900 dark:text-white">
                Provider Dashboard
            </h1>

             {/* Provider Profile Management */}

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <h2 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">
                My Service Profile
            </h2>

            {profileLoading ? (
                <p className="text-slate-500 dark:text-slate-400">Loading profile...</p>
            ) : (
                <>
                    <p className="mb-1 text-slate-700 dark:text-slate-300">
                        <strong>Name:</strong> {profile.full_name}
                    </p>

                    <p className="mb-4 text-slate-700 dark:text-slate-300">
                        <strong>Email:</strong> {profile.email}
                    </p>

                    <div className="mb-5">
                        <strong>Verification Status: </strong>

                        <span className="capitalize">
                            {profile.verification_status}
                        </span>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Availability:{" "}
                            {profile.is_available ? "Available" : "Unavailable"}
                        </p>
                    </div>

                    {profileError && (
                        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                            {profileError}
                        </p>
                    )}

                    {profileMessage && (
                        <p className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                            {profileMessage}
                        </p>
                    )}

                    <form onSubmit={saveProfile}>
                        <h3 className="mb-3 font-semibold text-slate-800 dark:text-slate-200">
                            Select Service Categories
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                            {[
                                "plumbing",
                                "electrical",
                                "cleaning",
                                "carpentry",
                                "painting",
                                "appliance repair",
                                "home maintenance"
                            ].map((category) => (
                                <label
                                    key={category}
                                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700 transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <input
                                        type="checkbox"
                                        checked={profile.service_categories.includes(category)}
                                        onChange={() => toggleCategory(category)}
                                    />

                                    <span className="capitalize">
                                        {category}
                                    </span>
                                </label>
                            ))}
                        </div>

                        <h3 className="mb-3 font-semibold text-slate-800 dark:text-slate-200">
                            Add Your Skills
                        </h3>

                        <div className="flex gap-2 mb-4">
                            <input
                                type="text"
                                value={newSkill}
                                onChange={(event) => setNewSkill(event.target.value)}
                                placeholder="Example: pipe repair"
                                maxLength={80}
                                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                            />

                            <button
                                type="button"
                                onClick={addSkill}
                                className="rounded-lg bg-slate-800 px-4 text-white transition hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                            >
                                Add
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2 mb-6">
                            {profile.skills.map((skill) => (
                                <span
                                    key={skill}
                                    className="flex items-center gap-2 rounded-full border border-blue-200 bg-blue-100 px-3 py-2 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                                >
                                    {skill}

                                    <button
                                        type="button"
                                        onClick={() => removeSkill(skill)}
                                        aria-label={`Remove ${skill}`}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>

                        <label className="mb-2 block font-semibold text-slate-700 dark:text-slate-300">
                            Experience (Years)
                        </label>

                        <input
                            type="number"
                            min="0"
                            max="60"
                            value={profile.experience_years}
                            onChange={(event) =>
                                setProfile((previous) => ({
                                    ...previous,
                                    experience_years: event.target.value
                                }))
                            }
                            className="mb-6 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white sm:w-48"
                        />

                        <div>
                            <button
                                type="submit"
                                disabled={profileSaving}
                                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {profileSaving ? "Saving..." : "Save Profile"}
                            </button>
                        </div>
                    </form>
                </>
            )}
        </section>       

            {
    bookings.length > 0 && (

        <RatingCard
            providerId={bookings[0].provider_id}
        />

    )
}




            {
                bookings.length === 0 ? (

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">

                        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                            No Bookings Assigned
                        </h2>

                    </div>

                ) :(

                    bookings.map((booking) => {

    console.log("Booking Data:", booking);

    return (

        <div
            key={booking.id}
            className="mb-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900"
        >

                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
        Booking Details
    </h2>

    {booking.status === "Pending" && (
        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
            New Booking Request
        </span>
    )}

    {booking.status === "Accepted" && (
        <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
            Booking Assigned to You
        </span>
    )}
</div>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Email:</strong> {booking.customer_email}
                            </p>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Address:</strong> {booking.address}
                            </p>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Latitude:</strong> {booking.latitude}
                            </p>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Longitude:</strong> {booking.longitude}
                            </p>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Date:</strong> {booking.booking_date}
                            </p>

                            <p className="text-slate-700 dark:text-slate-300">
                                <strong>Time:</strong> {booking.booking_time}
                            </p>

                            <div className="mt-3">

    <strong>Status : </strong>

    <span
        className={`px-3 py-1 rounded-full text-white font-semibold
        ${
            booking.status === "Accepted"
                ? "bg-green-600"
                : booking.status === "Rejected"
                ? "bg-red-600"
                : booking.status === "On The Way"
                ? "bg-blue-600"
                : booking.status === "Completed"
                ? "bg-emerald-700"
                : "bg-yellow-500"
        }`}
    >
        {booking.status || "Pending"}
    </span>

</div>

<RatingCard
    providerId={booking.provider_id || bookings[0]?.provider_id}
    bookingId={booking.id}
/>

{["Accepted", "On The Way", "In Progress"].includes(
    booking.status
) && (
    <div className="mt-4">
        <button
            type="button"
            onClick={() => handleCallCheck(booking)}
            disabled={checkingCallId === booking.id}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
            {checkingCallId === booking.id
                ? "Checking..."
                : "📞 Check Call Availability"}
        </button>

        {callResults[booking.id] && (
            <p
                className={`mt-2 text-sm font-medium ${
                    callResults[booking.id].available
                        ? "text-green-700"
                        : "text-amber-700"
                }`}
            >
                {callResults[booking.id].message}
            </p>
        )}
    </div>
)}

<button
    onClick={() => handleNavigate(booking)}
    className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-white transition hover:bg-indigo-700"
>
    🧭 Navigate
</button>
 
{
    booking.status === "Pending" && (

        <div className="flex gap-3 mt-4">

            <button
                onClick={() => handleAccept(booking.id)}
                className="rounded-lg bg-green-600 px-5 py-2 text-white transition hover:bg-green-700"
            >
                Accept
            </button>

            <button
                onClick={() => handleReject(booking.id)}
                className="rounded-lg bg-red-600 px-5 py-2 text-white transition hover:bg-red-700"
            >
                Reject
            </button>

        </div>

    )
}


{
    booking.status === "Accepted" && (

        <button
            onClick={async () => {

    await handleOnTheWay(booking.id);

    startLiveTracking(booking.id);

}}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white transition hover:bg-blue-700"
        >
            On The Way
        </button>

    )
}


{
    booking.status === "On The Way" && (
        <div className="mt-4 space-y-3">

            <div className="flex flex-wrap gap-2">
                <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInputs[booking.id] || ""}
                    onChange={(event) => {
                        const value = event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6);

                        setOtpInputs((prev) => ({
                            ...prev,
                            [booking.id]: value
                        }));
                    }}
                    placeholder="Enter customer 6-digit OTP"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                />

                <button
                    type="button"
                    onClick={() => handleVerifyOtp(booking.id)}
                    disabled={
                        !!otpLoading[booking.id] ||
                        (otpInputs[booking.id] || "").length !== 6
                    }
                    className="rounded-lg bg-indigo-600 px-5 py-2 text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                    Verify OTP
                </button>
            </div>

        </div>
    )
}

{
    booking.status === "In Progress" && (
        <button
            type="button"
            onClick={() => handleComplete(booking.id)}
            className="mt-4 rounded-lg bg-emerald-600 px-5 py-2 text-white transition hover:bg-emerald-700"
        >
            Mark as Completed
        </button>
    )
}



                        </div>

);

})

                )
            }

        </div>

    );

}