// LocationInput.jsx
import { useState, useRef, useEffect } from "react";

/**
 * A location picker with manual search (OpenStreetMap Nominatim — free, no API key)
 * and a "use my current location" action.
 *
 * value:    { name: string, lat: number, lng: number } | null
 * onChange: (loc) => void
 *
 * Note: Nominatim's public endpoint is rate-limited (~1 req/sec) and meant for
 * light usage. Fine for a hackathon/demo; for production traffic, proxy through
 * your own backend or swap in a paid geocoder.
 */
export default function LocationInput({
  value,
  onChange,
  label = "Location",
  placeholder = "City or airport...",
  icon = "pi-map-marker",
}) {
  const [query, setQuery] = useState(value?.name || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    setQuery(value?.name || "");
  }, [value?.name]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const search = (text) => {
    clearTimeout(debounceRef.current);
    if (!text || text.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          text
        )}&limit=5&addressdetails=1`;
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        const data = await res.json();
        setResults(Array.isArray(data) ? data : []);
        setOpen(true);
      } catch (err) {
        console.warn("Geocoding search failed:", err);
        setError("Couldn't search locations right now.");
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleInput = (e) => {
    const text = e.target.value;
    setQuery(text);
    search(text);
  };

  const handleSelect = (place) => {
    const shortName =
      place.display_name?.split(",").slice(0, 2).join(",").trim() || place.display_name;
    
    // Construct placeId like the backend does: "N" + place_id or osm_type first letter + osm_id
    const osmTypeLetter = place.osm_type ? place.osm_type.charAt(0).toUpperCase() : "N";
    const placeId = place.osm_id ? `${osmTypeLetter}${place.osm_id}` : `N${place.place_id}`;

    const loc = { 
      name: shortName, 
      lat: parseFloat(place.lat), 
      lng: parseFloat(place.lon),
      placeId: placeId
    };
    onChange(loc);
    setQuery(loc.name);
    setResults([]);
    setOpen(false);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser doesn't support location access.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
          const res = await fetch(url, { headers: { Accept: "application/json" } });
          const data = await res.json();
          const name =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.display_name?.split(",").slice(0, 2).join(",").trim() ||
            "Current location";
          const loc = { name, lat: latitude, lng: longitude };
          onChange(loc);
          setQuery(loc.name);
        } catch (err) {
          const loc = { name: "Current location", lat: latitude, lng: longitude };
          onChange(loc);
          setQuery(loc.name);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError("Couldn't get your location. Check location permissions.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="flex flex-col gap-1.5" ref={wrapRef}>
      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {label}
      </span>
      <div className="relative">
        <i
          className={`pi ${icon} absolute left-4 top-1/2 -translate-y-1/2 text-xs text-[var(--text-secondary)]`}
        />
        <input
          type="text"
          value={query}
          onChange={handleInput}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)] py-3.5 pl-10 pr-11 text-sm font-bold text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:border-[var(--theme-primary)] focus:outline-none shadow-sm"
        />
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          title="Use my current location"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-xl text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/10 transition-all active:scale-90 disabled:opacity-50"
        >
          <i className={`pi ${locating ? "pi-spin pi-spinner" : "pi-directions"} text-sm`} />
        </button>

        {open && (searching || results.length > 0 || query.trim()) && (
          <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg max-h-60 overflow-y-auto">
            {searching && (
              <div className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]">
                Searching...
              </div>
            )}
            {!searching &&
              results.map((place) => (
                <button
                  key={place.place_id}
                  type="button"
                  onClick={() => handleSelect(place)}
                  className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--theme-primary)]/10 transition-colors border-b border-[var(--border-subtle)]/50 last:border-0"
                >
                  <i className="pi pi-map-marker mt-0.5 text-[var(--theme-primary)] text-[10px]" />
                  <span className="leading-snug">{place.display_name}</span>
                </button>
              ))}
              
            {!searching && query.trim() && !results.some(r => r.display_name?.toLowerCase().includes(query.trim().toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  const loc = { name: query.trim(), lat: 0, lng: 0, placeId: `CUSTOM_${Date.now()}` };
                  onChange(loc);
                  setQuery(loc.name);
                  setResults([]);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-xs font-semibold text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/10 transition-colors border-b border-[var(--border-subtle)]/50 last:border-0"
              >
                <i className="pi pi-check-circle mt-0.5 text-[10px]" />
                <span className="leading-snug">Use "{query.trim()}"</span>
              </button>
            )}
          </div>
        )}
      </div>
      {error && <span className="text-[11px] font-semibold text-red-500">{error}</span>}
    </div>
  );
}