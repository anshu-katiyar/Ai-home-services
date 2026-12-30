import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { FaArrowLeft, FaCalendarAlt, FaCheckCircle, FaClock, FaMapMarkerAlt,  FaShieldAlt } from "react-icons/fa";

import { getServiceById } from "../services/serviceService";
import { createBooking } from "../services/bookingService";

import PaymentButton from "../components/PaymentButton";
import LocationPicker from "../components/LocationPicker";
import {
  getRecommendedProviders,
  trackProviderClick
} from "../services/recommendationService";
import {
    getMyAddresses,
    addMyAddress
} from "../services/accountService";


export default function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [providers, setProviders] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [impressionId, setImpressionId] = useState(null);

const [recommendationType, setRecommendationType] = useState(
    "history_based_baseline"
);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [providerError, setProviderError] = useState("");

const getLocalDateTime = () => {
  const now = new Date();

  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const time = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join(":");

  return { date, time };
};

const initialDateTime = getLocalDateTime();

const [form, setForm] = useState({
  address: "",
  booking_date: initialDateTime.date,
  booking_time: initialDateTime.time,
});

  const [location, setLocation] = useState(null);

  const [savedAddresses, setSavedAddresses] = useState([]);
const [selectedAddressId, setSelectedAddressId] = useState("");
const [addressLoading, setAddressLoading] = useState(true);
const [showNewAddress, setShowNewAddress] = useState(false);
const [addressSaving, setAddressSaving] = useState(false);


const [newAddress, setNewAddress] = useState({
  label: "Home",
  receiver_name: "",
  phone: "",
  alternate_phone: "",
  flat_house_no: "",
  building_name: "",
  address_line: "",
  landmark: "",
  city: "",
  state: "",
  postal_code: "",
  region: "Urban",
  is_default: false,
});


const loadSavedAddresses = async () => {
    try {
        const data = await getMyAddresses();
        const list = Array.isArray(data) ? data : [];

        setSavedAddresses(list);

        const defaultAddress = list.find(
            (address) => address.is_default
        );

        if (defaultAddress) {
            setSelectedAddressId(defaultAddress.id);
            setForm((prev) => ({
                ...prev,
                address: [
    defaultAddress.flat_house_no,
    defaultAddress.building_name,
    defaultAddress.address_line,
    defaultAddress.landmark,
    defaultAddress.city,
    defaultAddress.state,
    defaultAddress.postal_code
].filter(Boolean).join(", ")
            }));
        }
    } catch (err) {
        console.error("SAVED ADDRESS LOAD ERROR:", err);
    } finally {
        setAddressLoading(false);
    }
};


const handleSavedAddressSelect = (addressId) => {
  setSelectedAddressId(addressId);

  const selected = savedAddresses.find(
    (item) => item.id === addressId
  );

  if (!selected) return;

  setShowNewAddress(false);

  setForm((prev) => ({
    ...prev,
    address: [
      selected.flat_house_no,
      selected.building_name,
      selected.address_line,
      selected.landmark,
      selected.city,
      selected.state,
      selected.postal_code,
    ].filter(Boolean).join(", "),
  }));

  setNewAddress({
    label: selected.label || "Home",
    receiver_name: selected.receiver_name || "",
    phone: selected.phone || "",
    alternate_phone: selected.alternate_phone || "",
    flat_house_no: selected.flat_house_no || "",
    building_name: selected.building_name || "",
    address_line: selected.address_line || "",
    landmark: selected.landmark || "",
    city: selected.city || "",
    state: selected.state || "",
    postal_code: selected.postal_code || "",
    region: selected.region || "Urban",
    is_default: Boolean(selected.is_default),
});
};

const handleNewAddressSave = async (e) => {
  e.preventDefault();

  setAddressSaving(true);

  try {
    const payload = {
      ...newAddress,
      receiver_name: newAddress.receiver_name.trim(),
      phone: newAddress.phone.trim(),
      alternate_phone: newAddress.alternate_phone.trim() || null,
      flat_house_no: newAddress.flat_house_no.trim(),
      building_name: newAddress.building_name.trim() || null,
      address_line: newAddress.address_line.trim(),
      landmark: newAddress.landmark.trim() || null,
      city: newAddress.city.trim(),
      state: newAddress.state.trim(),
      postal_code: newAddress.postal_code.trim(),
    };

    const response = await addMyAddress(payload);
    const savedAddress = response.address;

    if (!savedAddress?.id) {
      throw new Error("Address was not returned by the server.");
    }

    setSavedAddresses((prev) => [...prev, savedAddress]);
    setSelectedAddressId(savedAddress.id);

    setForm((prev) => ({
      ...prev,
      address: [
        savedAddress.flat_house_no,
        savedAddress.building_name,
        savedAddress.address_line,
        savedAddress.landmark,
        savedAddress.city,
        savedAddress.state,
        savedAddress.postal_code,
      ].filter(Boolean).join(", "),
    }));

    setShowNewAddress(false);

    alert("Address saved successfully!");

  } catch (err) {
    console.error("ADDRESS SAVE ERROR:", err);
    alert(
      err.response?.data?.detail ||
      err.message ||
      "Unable to save address."
    );
  } finally {
    setAddressSaving(false);
  }
};


useEffect(() => {
    loadSavedAddresses();
}, []);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
  loadService();
  loadRecommendedProviders();
}, [id]);

  const loadService = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getServiceById(id);

console.log("BOOKING SERVICE:", data);

setService(data);
    } catch (err) {
    console.error("SERVICE LOAD ERROR:", err);

    setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load this service."
    );
} finally {
      setLoading(false);
    }
  };

const loadRecommendedProviders = async () => {
  try {
    setProvidersLoading(true);
    setProviderError("");

    const data = await getRecommendedProviders(id);
    const list = data.recommendations || [];

    setImpressionId(data.impression_id || null);

    setRecommendationType(
    data.recommendation_type || "hybrid_rule_based_v1"
);

setProviders(list);

    // Automatically select the highest-ranked provider.
    // The customer can choose another provider.
    setSelectedProvider(list[0] || null);
  } catch (err) {
    console.error("PROVIDER RECOMMENDATION ERROR:", err);

    setProviders([]);
    setSelectedProvider(null);

    setProviderError(
      err.response?.data?.detail ||
      "Unable to load recommended providers."
    );
  } finally {
    setProvidersLoading(false);
  }
};

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
        ...prev,
        [name]: value
    }));

    if (name === "address") {
        setSelectedAddressId("");
    }
};

  const handleProviderSelect = async (provider) => {
    // Select provider immediately
    setSelectedProvider(provider);

    if (!impressionId) {
        console.warn("Impression ID unavailable. Click not tracked.");
        return;
    }

    try {
        const result = await trackProviderClick({
            impression_id: impressionId,
            provider_id: provider.provider_id
        });

        console.log("PROVIDER CLICK TRACKED:", result);

    } catch (err) {
        // Tracking failure should not block booking
        console.error(
            "PROVIDER CLICK TRACKING ERROR:",
            err.response?.data || err.message
        );
    }
};

  const validateBooking = () => {

    if (!selectedProvider) {
      alert("Please select an available service provider.");
      return false;
    }

if (!selectedAddressId) {
    alert("Please save a new address or select a saved address first.");
    return false;
}

    if (!form.booking_date) {
      alert("Please select booking date.");
      return false;
    }

    if (!form.booking_time) {
      alert("Please select booking time.");
      return false;
    }

    const selectedDateTime = new Date(
    `${form.booking_date}T${form.booking_time}`
);

if (selectedDateTime < new Date()) {
    alert("Please select a future date and time.");
    return false;
}

    if (!location) {
      alert("Please select your location on the map.");
      return false;
    }

    return true;
  };

  
const prepareBooking = async () => {
    const selectedPosition = providers.findIndex(
    (provider) =>
        provider.provider_id === selectedProvider.provider_id
);

const selectedAddress = savedAddresses.find(
    (address) => address.id === selectedAddressId
);

const bookingData = {
    service_id: id,
    provider_id: selectedProvider.provider_id,
    address: form.address,
    address_id: selectedAddressId,
contact_name: selectedAddress?.receiver_name || null,
contact_phone: selectedAddress?.phone || null,
alternate_phone: selectedAddress?.alternate_phone || null,
    booking_date: form.booking_date,
    booking_time: form.booking_time,
    latitude: location?.lat,
    longitude: location?.lng,
    payment_method: "Online",

    // Recommendation tracking
    recommendation_impression_id: impressionId,
    recommended_position:
        selectedPosition >= 0 ? selectedPosition + 1 : null,
    recommendation_source: recommendationType
};
    try {
        const res = await createBooking(bookingData);
        console.log("PENDING BOOKING CREATED:", res.data);

        return res.data.booking_id;
    } catch (err) {
        console.error("BOOKING CREATION ERROR:", err);

        throw new Error(
            err.response?.data?.detail ||
            "Unable to create booking"
        );
    }
};

const handlePaymentSuccess = () => {
    navigate("/my-bookings");
};

const goToPayment = () => {
    if (!validateBooking()) return;

    const selectedAddress = savedAddresses.find(
        (address) => address.id === selectedAddressId
    );

    navigate("/payment", {
        state: {
            service,
            booking: {
                service_id: id,
                provider_id: selectedProvider.provider_id,
                address: form.address,
                address_id: selectedAddressId,
                contact_name: selectedAddress?.receiver_name || null,
                contact_phone: selectedAddress?.phone || null,
                alternate_phone: selectedAddress?.alternate_phone || null,
                booking_date: form.booking_date,
                booking_time: form.booking_time,
                latitude: location?.lat,
                longitude: location?.lng,
                payment_method: "Online",
                recommendation_impression_id: impressionId,
                recommended_position: (() => {
                    const position = providers.findIndex(
                        (provider) =>
                            provider.provider_id === selectedProvider.provider_id
                    );
                    return position >= 0 ? position + 1 : null;
                })(),
                recommendation_source: recommendationType
            },
            provider: selectedProvider
        }
    });
};


  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-5 py-12">

        <div className="mx-auto max-w-6xl">

          <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">

            <div className="space-y-6">

              <div className="h-32 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />

              <div className="h-96 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />

            </div>

            <div className="h-80 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />

          </div>

        </div>

      </main>
    );
  }

  if (error || !service) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-5">

        <div className="max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30 text-2xl">
            ⚠️
          </div>

          <h1 className="mt-5 text-2xl font-black text-slate-900 dark:text-white">
            Service unavailable
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {error || "This service could not be loaded."}
          </p>

          <button
            onClick={() => navigate("/services")}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Back to Services
          </button>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">

      {/* Top */}

      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">

        <div className="mx-auto max-w-6xl px-5 py-4 sm:px-6">

          <button
            onClick={() =>
              navigate(`/services/${service.id}`)
            }
            className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600"
          >
            <FaArrowLeft className="text-xs" />
            Back to service
          </button>

        </div>

      </div>

      {/* Content */}

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:py-14">

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">

          {/* LEFT */}

          <div>

            <div className="mb-8">

              <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
                Book your service
              </p>

              <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                Schedule a professional
              </h1>

              <p className="mt-3 text-slate-500 dark:text-slate-400">
                Choose your location, date and preferred time.
              </p>

            </div>

            {/* Address */}

            <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600">
                  <FaMapMarkerAlt />
                </div>

                <div>

                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Service location
                  </h2>

                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Where should our professional visit?
                  </p>

                </div>

              </div>

              <div className="mt-6 space-y-4">
    {addressLoading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading saved addresses...
        </p>
    ) : (
        <>
            {savedAddresses.length > 0 && (
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Select Saved Address
                    </label>

                    <select
    value={selectedAddressId}
    onChange={(e) => handleSavedAddressSelect(e.target.value)}
    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
>
                        <option value="">Choose an address</option>

                        {savedAddresses.map((address) => (
                            <option key={address.id} value={address.id}>
    {address.label} - {
        [
            address.flat_house_no,
            address.building_name,
            address.address_line,
            address.city
        ].filter(Boolean).join(", ")
    }
    {address.is_default ? " (Default)" : ""}
</option>
                        ))}
                    </select>
                </div>
            )}

            <button
                type="button"
                onClick={() => setShowNewAddress(!showNewAddress)}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
                {showNewAddress ? "− Cancel" : "+ Add New Address"}
            </button>

            {showNewAddress && (
                <form
                    onSubmit={handleNewAddressSave}
                    className="space-y-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4"
                >
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                        Save New Address
                    </h3>

                    <select
                        name="label"
                        value={newAddress.label}
                        onChange={(e) =>
                            setNewAddress({
                                ...newAddress,
                                label: e.target.value
                            })
                        }
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm"
                    >
                        <option value="Home">Home</option>
<option value="Work">Work</option>
<option value="Company">Company</option>
                        <option value="Other">Other</option>
                    </select>

                    {[
    ["receiver_name", "Full Name"],
    ["phone", "Mobile Number"],
    ["alternate_phone", "Alternate Mobile Number (Optional)"],
    ["flat_house_no", "Flat / House Number"],
    ["building_name", "Building Name (Optional)"],
    ["address_line", "Street / Area / Complete Address"],
    ["landmark", "Famous Landmark (Optional)"],
    ["city", "City"],
    ["state", "State"],
    ["postal_code", "PIN Code"]
].map(([name, placeholder]) => (
                        <input
    key={name}
    name={name}
    type={
        ["phone", "alternate_phone", "postal_code"].includes(name)
            ? "tel"
            : "text"
    }
    inputMode={
        ["phone", "alternate_phone", "postal_code"].includes(name)
            ? "numeric"
            : "text"
    }
    value={newAddress[name] || ""}
    onChange={(e) =>
        setNewAddress({
            ...newAddress,
            [name]: ["phone", "alternate_phone", "postal_code"].includes(name)
                ? e.target.value.replace(/\D/g, "").slice(0, name === "postal_code" ? 6 : 10)
                : e.target.value
        })
    }
    maxLength={
        name === "postal_code" ? 6 :
        ["phone", "alternate_phone"].includes(name) ? 10 :
        undefined
    }
    pattern={
        ["phone", "alternate_phone"].includes(name)
            ? "[6-9][0-9]{9}"
            : name === "postal_code"
                ? "[0-9]{6}"
                : undefined
    }
    placeholder={placeholder}
    required={!["landmark", "alternate_phone", "building_name"].includes(name)}
    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
/>
                    ))}

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
    <label className="mb-3 block text-sm font-semibold text-slate-700 dark:text-slate-200">
        Select Your Region
    </label>

    <div className="flex flex-wrap gap-6">
        {["Urban", "Rural"].map((region) => (
            <label
                key={region}
                className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
                <input
                    type="radio"
                    name="region"
                    value={region}
                    checked={newAddress.region === region}
                    onChange={(e) =>
                        setNewAddress({
                            ...newAddress,
                            region: e.target.value
                        })
                    }
                    className="h-4 w-4 accent-blue-600"
                />
                {region}
            </label>
        ))}
    </div>
</div>
<button
    type="submit"
    disabled={addressSaving}
    className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
>
    {addressSaving ? "Saving Address..." : "Save Address"}
</button>
                </form>
            )}
        </>
    )}
</div>

              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                rows={3}
                placeholder="Enter your complete address..."
                className="mt-6 w-full resize-none rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />

              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">

                <LocationPicker
                  onLocationSelect={(loc) => {
                    setLocation(loc);
                    console.log(
                      "Selected Location:",
                      loc
                    );
                  }}
                />

              </div>

              {location && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm font-medium text-emerald-700">

                  <FaCheckCircle />

                  Location selected successfully

                </div>
              )}

            </div>

            {/* AI Recommended Providers */}
<div className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm">
  <div className="mb-5">
    <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
      AI Recommendations
    </p>

    <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
      Choose your service professional
    </h2>

    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
      Compare available providers and select your preferred professional.
    </p>
  </div>

  {providersLoading && (
    <p className="text-sm text-slate-500 dark:text-slate-400">
      Finding recommended providers...
    </p>
  )}

  {providerError && (
    <div className="rounded-xl bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700">
      {providerError}
    </div>
  )}

  {!providersLoading &&
    !providerError &&
    providers.length === 0 && (
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800">
        No eligible providers are currently available for this service.
      </div>
    )}

  <div className="space-y-3">
    {providers.map((provider) => {
      const isSelected =
        selectedProvider?.provider_id === provider.provider_id;

      return (
        <button
          key={provider.provider_id}
          type="button"
          onClick={() => handleProviderSelect(provider)}          className={`w-full rounded-2xl border p-4 text-left transition ${
            isSelected
              ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-100"
              : "border-slate-200 dark:border-slate-700 hover:border-blue-300"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                {provider.provider_name}
              </h3>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {provider.matched_category || service.category}
              </p>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                ⭐ {Number(provider.average_rating || 0).toFixed(1)} rating
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {provider.completed_bookings || 0} completed bookings
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
  {provider.verified_reviews_used || 0} verified reviews
</p>
            </div>

            <div className="text-right">
              <span className="rounded-full bg-white dark:bg-slate-900 px-3 py-1 text-xs font-bold text-blue-700">
                Score: {provider.recommendation_score}/100
              </span>

              <details className="mt-3 text-xs text-slate-600 dark:text-slate-300">
  <summary className="cursor-pointer font-semibold text-blue-700 dark:text-blue-300">
    Why this score?
  </summary>

  <div className="mt-2 space-y-1 text-left">
    <p>Rating: {provider.score_breakdown?.rating_score ?? 0}</p>
    <p>Completion: {provider.score_breakdown?.completion_score ?? 0}</p>
    <p>Experience: {provider.score_breakdown?.experience_score ?? 0}</p>
    <p>Bookings: {provider.score_breakdown?.booking_score ?? 0}</p>
    <p>Verified reviews: {provider.score_breakdown?.review_count_score ?? 0}</p>
    <p>New provider boost: {provider.score_breakdown?.new_provider_boost ?? 0}</p>
    <p>Cancellation penalty: {provider.score_breakdown?.cancellation_penalty ?? 0}</p>
  </div>
</details>



              <p className="mt-3 text-sm font-semibold text-blue-700 dark:text-blue-300">
                {isSelected ? "✓ Selected" : "Select"}
              </p>
            </div>
          </div>
        </button>
      );
    })}
  </div>
</div>

            {/* Date / Time */}

            <div className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600">
                  <FaCalendarAlt />
                </div>

                <div>

                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Schedule your visit
                  </h2>

                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Select a convenient date and time.
                  </p>

                </div>

              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Date
                  </label>

                  <input
                    type="date"
                    name="booking_date"
                    value={form.booking_date}
                    min={getLocalDateTime().date}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />

                </div>

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Preferred time
                  </label>

                  <input
                    type="time"
                    name="booking_time"
                    value={form.booking_time}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />

                </div>

              </div>

            </div>

          </div>

          {/* RIGHT — SUMMARY */}

          <aside>

            <div className="sticky top-24 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-lg">

              <p className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Booking summary
              </p>

              <h2 className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                {service.name}
              </h2>

              <div className="mt-2 inline-flex rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-bold text-blue-600">
                {service.category}
              </div>

              <div className="my-6 h-px bg-slate-100 dark:bg-slate-800" />

              <div className="space-y-4 text-sm">

                <div className="flex justify-between">

                  <span className="text-slate-500 dark:text-slate-400">
                    Service
                  </span>

                  <span className="font-semibold text-slate-900 dark:text-white">
                    {service.name}
                  </span>

                </div>

                <div className="flex justify-between">

                  <span className="text-slate-500 dark:text-slate-400">
                    Visit
                  </span>

                  <span className="font-semibold text-slate-900 dark:text-white">
                    At your location
                  </span>

                </div>

                <div className="flex justify-between">

                  <span className="text-slate-500 dark:text-slate-400">
                    Price
                  </span>

                  <span className="font-bold text-blue-600">
                    ₹{service.price}
                  </span>

                </div>

              </div>

              <div className="my-6 h-px bg-slate-100 dark:bg-slate-800" />

              <div className="flex items-end justify-between">

                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Total
                </span>

                <span className="text-3xl font-black text-slate-900 dark:text-white">
                  ₹{service.price}
                </span>

              </div>

              <div className="mt-6 rounded-2xl bg-slate-50 dark:bg-slate-950 p-4">

                <div className="flex gap-3">

                  <FaShieldAlt className="mt-1 shrink-0 text-emerald-500" />

                  <div>

                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      Secure payment
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Your payment is processed securely through Razorpay.
                    </p>

                  </div>

                </div>

              </div>

              
<button
    type="button"
    onClick={goToPayment}
    className="w-full rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700"
>
    Continue to Secure Payment
</button>


              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                <FaClock />
                Quick booking • Verified professionals
              </div>

            </div>

          </aside>

        </div>

      </section>

    </main>
  );
}