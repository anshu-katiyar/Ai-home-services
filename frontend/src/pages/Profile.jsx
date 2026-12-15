
import { useEffect, useState } from "react";
import {
    getMyAccount,
    updateMyAccount,
    getMyAddresses,
    addMyAddress,
    updateMyAddress,
    deleteMyAddress,
    setDefaultMyAddress,
    sendMobileOTP,
    verifyMobileOTP
} from "../services/accountService";

const emptyAddress = {
    label: "Home",
    receiver_name: "",
    phone: "",
    address_line: "",
    landmark: "",
    city: "",
    state: "",
    postal_code: "",
    is_default: false
};

export default function Profile() {
    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");

    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [otpLoading, setOtpLoading] = useState(false);

    const [addresses, setAddresses] = useState([]);
    const [addressForm, setAddressForm] = useState(emptyAddress);
    const [editingId, setEditingId] = useState(null);
    const [showAddressForm, setShowAddressForm] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [addressSaving, setAddressSaving] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        loadProfile();
    }, []);

    const getErrorMessage = (err, fallback) =>
        err.response?.data?.detail || fallback;

    const loadProfile = async () => {
        try {
            const [profileData, addressData] = await Promise.all([
                getMyAccount(),
                getMyAddresses()
            ]);

            setProfile(profileData);
            setFullName(profileData.full_name || "");
            setMobileNumber(profileData.mobile_number || "");
            setAddresses(Array.isArray(addressData) ? addressData : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load account"));
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");

        try {
            const result = await updateMyAccount({
                full_name: fullName,
                mobile_number: mobileNumber
            });

            setProfile(result.profile);
            setMessage("Profile updated successfully!");
        } catch (err) {
            setError(getErrorMessage(err, "Profile update failed"));
        } finally {
            setSaving(false);
        }
    };

   const handleSendMobileOTP = async () => {
    setError("");
    setMessage("");

    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
        setError("Please enter a valid 10-digit mobile number.");
        return;
    }

    // Save the number before requesting OTP.
    try {
        setOtpLoading(true);

        const result = await updateMyAccount({
            mobile_number: mobileNumber
        });

        setProfile(result.profile);
        setOtp("");
        setOtpSent(false);

        const response = await sendMobileOTP();

        setOtpSent(true);
        setMessage(response.message);
    } catch (err) {
        setError(getErrorMessage(err, "Unable to send OTP"));
    } finally {
        setOtpLoading(false);
    }
};

const handleVerifyMobileOTP = async () => {
    if (!/^\d{6}$/.test(otp)) {
        setError("Enter a valid 6-digit OTP.");
        return;
    }

    try {
        setOtpLoading(true);
        setError("");

        await verifyMobileOTP(otp);

        const updatedProfile = await getMyAccount();

        setProfile(updatedProfile);
        setMobileNumber(updatedProfile.mobile_number || "");
        setOtp("");
        setOtpSent(false);
        setMessage("Mobile number verified successfully!");
    } catch (err) {
        setError(getErrorMessage(err, "OTP verification failed"));
    } finally {
        setOtpLoading(false);
    }
}; 

    const openAddAddress = () => {
        setEditingId(null);
        setAddressForm({
            ...emptyAddress,
            receiver_name: profile?.full_name || "",
            phone: profile?.mobile_number || ""
        });
        setShowAddressForm(true);
        setError("");
        setMessage("");
    };

    const openEditAddress = (address) => {
        setEditingId(address.id);
        setAddressForm({
            label: address.label || "Home",
            receiver_name: address.receiver_name || "",
            phone: address.phone || "",
            address_line: address.address_line || "",
            landmark: address.landmark || "",
            city: address.city || "",
            state: address.state || "",
            postal_code: address.postal_code || "",
            is_default: Boolean(address.is_default)
        });
        setShowAddressForm(true);
        setError("");
        setMessage("");
    };

    const handleAddressChange = (e) => {
        const { name, value, type, checked } = e.target;

        setAddressForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleAddressSubmit = async (e) => {
        e.preventDefault();
        setAddressSaving(true);
        setError("");
        setMessage("");

        try {
            if (editingId) {
                await updateMyAddress(editingId, addressForm);
                setMessage("Address updated successfully!");
            } else {
                await addMyAddress(addressForm);
                setMessage("Address added successfully!");
            }

            const updatedAddresses = await getMyAddresses();
            setAddresses(updatedAddresses);

            setShowAddressForm(false);
            setEditingId(null);
            setAddressForm(emptyAddress);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to save address"));
        } finally {
            setAddressSaving(false);
        }
    };

    const handleDeleteAddress = async (addressId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this address?"
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            await deleteMyAddress(addressId);
            setAddresses(await getMyAddresses());
            setMessage("Address deleted successfully!");
        } catch (err) {
            setError(getErrorMessage(err, "Unable to delete address"));
        }
    };

    const handleSetDefault = async (addressId) => {
        setError("");
        setMessage("");

        try {
            await setDefaultMyAddress(addressId);
            setAddresses(await getMyAddresses());
            setMessage("Default address updated!");
        } catch (err) {
            setError(getErrorMessage(err, "Unable to update default address"));
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50">
                <div className="text-sm font-medium text-slate-500">
                    Loading your account...
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen bg-slate-50 p-8 text-red-600">
                {error || "Unable to load account"}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f7f8fa] px-4 py-10 sm:px-6">
            <div className="mx-auto max-w-5xl">

                {/* Header */}
                <div className="mb-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                        HOMEAI ACCOUNT
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        My Account
                    </h1>
                    <p className="mt-2 text-slate-500">
                        Manage your profile and saved addresses.
                    </p>
                </div>

                {/* Alerts */}
                {message && (
                    <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* Profile Card */}
                <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-7 flex items-center gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-2xl font-bold text-white">
                            {profile.full_name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div>
                            <h2 className="text-xl font-bold text-slate-900">
                                {profile.full_name}
                            </h2>
                            <p className="mt-1 text-sm capitalize text-slate-500">
                                {profile.role} account
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSave} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                    minLength={2}
                                    maxLength={100}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    value={profile.email || ""}
                                    disabled
                                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Mobile Number
                                </label>
                                <input
                                    type="tel"
                                    value={mobileNumber}
                                    onChange={(e) => setMobileNumber(e.target.value)}
                                    maxLength={10}
                                    pattern="[6-9][0-9]{9}"
                                    placeholder="10-digit mobile number"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                                />
                                {profile.mobile_verified ? (
    <p className="mt-2 text-sm font-semibold text-emerald-600">
        ✓ Mobile Number Verified
    </p>
) : (
    <div className="mt-3 space-y-3">

        <p className="text-xs text-amber-600">
            Mobile number is optional. Verify it to enable
            verified contact features.
        </p>

        {!otpSent ? (
            <button
                type="button"
                onClick={handleSendMobileOTP}
                disabled={otpLoading || !mobileNumber}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm
                font-semibold text-white disabled:opacity-50"
            >
                {otpLoading ? "Sending..." : "Verify Mobile"}
            </button>
        ) : (
            <>
                <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    maxLength={6}
                    className="w-full rounded-xl border px-4 py-3"
                />

                <button
                    type="button"
                    onClick={handleVerifyMobileOTP}
                    disabled={otpLoading || otp.length !== 6}
                    className="rounded-lg bg-emerald-600 px-4 py-2
                    text-sm font-semibold text-white disabled:opacity-50"
                >
                    {otpLoading ? "Verifying..." : "Verify OTP"}
                </button>
            </>
        )}
    </div>
)}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Profile"}
                        </button>
                    </form>
                </section>

                {/* Address Section */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
                                DELIVERY DETAILS
                            </p>
                            <h2 className="mt-1 text-2xl font-bold text-slate-900">
                                Saved Addresses
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Manage the addresses connected to your account.
                            </p>
                        </div>

                        {!showAddressForm && (
                            <button
                                type="button"
                                onClick={openAddAddress}
                                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                            >
                                + Add Address
                            </button>
                        )}
                    </div>

                    {/* Address Form */}
                    {showAddressForm && (
                        <form
                            onSubmit={handleAddressSubmit}
                            className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
                        >
                            <div className="mb-5 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-slate-900">
                                    {editingId ? "Edit Address" : "Add New Address"}
                                </h3>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddressForm(false);
                                        setEditingId(null);
                                    }}
                                    className="text-sm font-medium text-slate-500 hover:text-red-600"
                                >
                                    Cancel
                                </button>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Address Type
                                    </label>
                                    <select
                                        name="label"
                                        value={addressForm.label}
                                        onChange={handleAddressChange}
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    >
                                        <option value="Home">Home</option>
                                        <option value="Office">Office</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Receiver Name
                                    </label>
                                    <input
                                        name="receiver_name"
                                        value={addressForm.receiver_name}
                                        onChange={handleAddressChange}
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        placeholder="Full name"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Mobile Number
                                    </label>
                                    <input
                                        name="phone"
                                        type="tel"
                                        value={addressForm.phone}
                                        onChange={handleAddressChange}
                                        required
                                        pattern="[6-9][0-9]{9}"
                                        maxLength={10}
                                        placeholder="10-digit mobile number"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        PIN Code
                                    </label>
                                    <input
                                        name="postal_code"
                                        value={addressForm.postal_code}
                                        onChange={handleAddressChange}
                                        required
                                        pattern="[0-9]{6}"
                                        maxLength={6}
                                        placeholder="6-digit PIN code"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Complete Address
                                    </label>
                                    <textarea
                                        name="address_line"
                                        value={addressForm.address_line}
                                        onChange={handleAddressChange}
                                        required
                                        minLength={5}
                                        maxLength={250}
                                        rows={3}
                                        placeholder="House number, street, area..."
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Landmark (Optional)
                                    </label>
                                    <input
                                        name="landmark"
                                        value={addressForm.landmark}
                                        onChange={handleAddressChange}
                                        maxLength={150}
                                        placeholder="Near school, hospital..."
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        City
                                    </label>
                                    <input
                                        name="city"
                                        value={addressForm.city}
                                        onChange={handleAddressChange}
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        placeholder="City"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        State
                                    </label>
                                    <input
                                        name="state"
                                        value={addressForm.state}
                                        onChange={handleAddressChange}
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        placeholder="State"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    name="is_default"
                                    checked={addressForm.is_default}
                                    onChange={handleAddressChange}
                                    className="h-4 w-4 accent-blue-600"
                                />
                                Set as default address
                            </label>

                            <button
                                type="submit"
                                disabled={addressSaving}
                                className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                            >
                                {addressSaving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Address"
                                        : "Save Address"}
                            </button>
                        </form>
                    )}

                    {/* Address List */}
                    {addresses.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center">
                            <div className="mb-3 text-4xl">⌖</div>
                            <h3 className="font-semibold text-slate-900">
                                No saved addresses yet
                            </h3>
                            <p className="mt-2 text-sm text-slate-500">
                                Add your home or office address to manage your details.
                            </p>
                            {!showAddressForm && (
                                <button
                                    type="button"
                                    onClick={openAddAddress}
                                    className="mt-5 font-semibold text-blue-600 hover:text-blue-800"
                                >
                                    Add your first address
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {addresses.map((address) => (
                                <div
                                    key={address.id}
                                    className={`rounded-2xl border p-5 transition ${
                                        address.is_default
                                            ? "border-blue-300 bg-blue-50/40"
                                            : "border-slate-200 bg-white hover:border-slate-300"
                                    }`}
                                >
                                    <div className="mb-4 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                                                {address.label}
                                            </span>
                                            {address.is_default && (
                                                <span className="text-xs font-semibold text-blue-700">
                                                    DEFAULT
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-lg text-slate-400">
                                            {address.label === "Home" ? "⌂" : address.label === "Office" ? "▤" : "⌖"}
                                        </span>
                                    </div>

                                    <h3 className="font-bold text-slate-900">
                                        {address.receiver_name}
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {address.phone}
                                    </p>

                                    <p className="mt-3 text-sm leading-6 text-slate-600">
                                        {address.address_line}
                                        {address.landmark && `, ${address.landmark}`}
                                        <br />
                                        {address.city}, {address.state} - {address.postal_code}
                                    </p>

                                    <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-200 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => openEditAddress(address)}
                                            className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDeleteAddress(address.id)}
                                            className="text-sm font-semibold text-red-600 hover:text-red-800"
                                        >
                                            Delete
                                        </button>

                                        {!address.is_default && (
                                            <button
                                                type="button"
                                                onClick={() => handleSetDefault(address.id)}
                                                className="text-sm font-semibold text-slate-700 hover:text-blue-700"
                                            >
                                                Set Default
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <p className="mt-6 text-center text-xs text-slate-400">
                    Your HomeAI account information is managed securely.
                </p>
            </div>
        </div>
    );
}
