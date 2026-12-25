
import { useEffect, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents,
    LayersControl,
    LayerGroup,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icon
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const defaultLocation = {
    lat: 28.6139,
    lng: 77.2090,
};

// Automatically move map when coordinates change
function MapViewUpdater({ position }) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.flyTo(
                [position.lat, position.lng],
                18,
                { animate: true, duration: 1.2 }
            );
        }
    }, [position, map]);

    return null;
}

// Map click and marker drag
function LocationMarker({ marker, setMarker, onLocationSelect }) {
    useMapEvents({
        click(e) {
            const location = {
                lat: e.latlng.lat,
                lng: e.latlng.lng,
            };

            setMarker(location);
            onLocationSelect(location);
        },
    });

    return marker ? (
        <Marker
            position={[marker.lat, marker.lng]}
            draggable={true}
            eventHandlers={{
                dragend: (e) => {
                    const position = e.target.getLatLng();

                    const location = {
                        lat: position.lat,
                        lng: position.lng,
                    };

                    setMarker(location);
                    onLocationSelect(location);
                },
            }}
        />
    ) : null;
}

export default function LocationPicker({ onLocationSelect }) {
    const [marker, setMarker] = useState(defaultLocation);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [searchResults, setSearchResults] = useState([]);


    // Get current location
    useEffect(() => {
        if (!navigator.geolocation) return;

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const current = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                };

                setMarker(current);
                onLocationSelect(current);
            },
            (error) => {
                console.log("Location Error:", error);
            }
        );
    }, []);

    // Search address using OpenStreetMap Nominatim
const searchLocation = async () => {
    if (!search.trim()) {
        alert("Please enter an address.");
        return;
    }

    try {
        setLoading(true);

        let location = null;
        let displayName = "";

        // First attempt: OpenStreetMap Nominatim
        try {
            const params = new URLSearchParams({
                format: "jsonv2",
                q: `${search.trim()}, Uttar Pradesh, India`,
                countrycodes: "in",
                addressdetails: "1",
                limit: "10",
            });

            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?${params}`
            );

            if (response.ok) {
                const data = await response.json();

                if (data.length > 0) {
                   setSearchResults(
                      data.map((item) => ({
                          lat: Number(item.lat),
                          lng: Number(item.lon),
                          displayName: item.display_name,
                      }))
                    );

                    location = {
                        lat: Number(data[0].lat),
                        lng: Number(data[0].lon),
                  };

                  displayName = data[0].display_name;
            }
            }
        } catch (error) {
            console.log("Nominatim search failed:", error);
        }

        // Second attempt: Photon geocoding
        if (!location) {
            const response = await fetch(
                `https://photon.komoot.io/api/?q=${encodeURIComponent(
                    search.trim() + ", Uttar Pradesh, India"
                )}&limit=5&lang=en`
            );

            if (!response.ok) {
                throw new Error("Location search service unavailable.");
            }

            const data = await response.json();

            if (data.features?.length > 0) {
    setSearchResults(
        data.features.map((item) => ({
            lat: Number(item.geometry.coordinates[1]),
            lng: Number(item.geometry.coordinates[0]),
            displayName: [
                item.properties.name,
                item.properties.street,
                item.properties.city,
                item.properties.state,
                item.properties.country,
            ].filter(Boolean).join(", "),
        }))
    );

    const result = data.features[0];
                const [lng, lat] = result.geometry.coordinates;

                location = {
                    lat: Number(lat),
                    lng: Number(lng),
                };

                displayName = [
                    result.properties.name,
                    result.properties.city,
                    result.properties.state,
                    result.properties.country,
                ].filter(Boolean).join(", ");
            }
        }

        if (
            !location ||
            !Number.isFinite(location.lat) ||
            !Number.isFinite(location.lng)
        ) {
            alert(
                "Location not found. Try adding village, block, district and PIN code."
            );
            return;
        }

        setMarker(location);
        onLocationSelect(location);

        console.log("SEARCH RESULT:", displayName);
        console.log("COORDINATES:", location);

    } catch (error) {
        console.error("LOCATION SEARCH ERROR:", error);
        alert("Unable to search location. Please try again.");
    } finally {
        setLoading(false);
    }
};


    return (
        <div className="space-y-4">

            {/* Search */}
            <div className="flex gap-2">
                <input
                    type="text"
                    placeholder="Search full address, apartment, area or PIN code"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            searchLocation();
                        }
                    }}
                    className="min-w-0 flex-1 rounded-lg border p-3"
                />

                <button
                    type="button"
                    onClick={searchLocation}
                    disabled={loading}
                    className="rounded-lg bg-blue-600 px-5 text-white disabled:opacity-50"
                >
                    {loading ? "Searching..." : "Search"}
                </button>
            </div>


            {/* Search Results */}
{searchResults.length > 0 && (
    <div className="rounded-lg border bg-white shadow-sm">
        <p className="border-b p-3 font-semibold">
            Select your location
        </p>

        {searchResults.map((item, index) => (
            <button
                key={index}
                type="button"
                onClick={() => {
                    const location = {
                        lat: item.lat,
                        lng: item.lng,
                    };

                    setMarker(location);
                    onLocationSelect(location);
                    setSearch(item.displayName);
                    setSearchResults([]);
                }}
                className="block w-full border-b p-3 text-left text-sm hover:bg-gray-100"
            >
                {item.displayName}
            </button>
        ))}
    </div>
)}

            {/* Map */}
            <MapContainer
                center={[defaultLocation.lat, defaultLocation.lng]}
                zoom={13}
                scrollWheelZoom={true}
                style={{
                    width: "100%",
                    height: "400px",
                }}
            >
<LayersControl position="topright">
    {/* Detailed Street Map */}
    <LayersControl.BaseLayer checked name="Detailed Map">
        <TileLayer
            attribution='&copy; OpenStreetMap contributors &copy; CARTO'
            url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
            maxZoom={20}
        />
    </LayersControl.BaseLayer>

    {/* Standard Map */}
    <LayersControl.BaseLayer name="Standard Map">
        <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={20}
        />
    </LayersControl.BaseLayer>

    {/* Satellite Map */}
   <LayersControl.BaseLayer name="Satellite">
    <LayerGroup>
        {/* Satellite Imagery */}
        <TileLayer
            attribution='Tiles &copy; Esri'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={20}
        />

        {/* Roads and Place Names */}
        <TileLayer
            attribution='Tiles &copy; Esri'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            maxZoom={20}
            opacity={1}
        />
    </LayerGroup>
</LayersControl.BaseLayer>

</LayersControl>


                <MapViewUpdater position={marker} />

                <LocationMarker
                    marker={marker}
                    setMarker={setMarker}
                    onLocationSelect={onLocationSelect}
                />
            </MapContainer>

            {/* Coordinates */}
            <div className="rounded-lg bg-white p-4 text-center shadow">
                <p>
                    <strong>Latitude:</strong>{" "}
                    {marker.lat.toFixed(6)}
                </p>

                <p>
                    <strong>Longitude:</strong>{" "}
                    {marker.lng.toFixed(6)}
                </p>
            </div>

        </div>
    );
}
