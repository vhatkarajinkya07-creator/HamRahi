import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { destinations as staticDestinations } from "../../data/destinations";
import { mapDestinationDetails } from "../../services/destinationMapper";
import LocationInput from "./LocationInput";
import TripMap from "./TripMap";

const budgetOptions = ["Low", "Medium", "High"].map((value) => ({ label: value, value }));
const styleOptions = ["Solo", "Couple", "Family", "Friends"].map((value) => ({ label: value, value }));

export default function Itinerary() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefilledPlaceId = location.state?.placeId;
  const prefilledDestinationName = location.state?.destinationName;

  const [wishlistItems, setWishlistItems] = useState([]);
  const [selectedDestName, setSelectedDestName] = useState(prefilledDestinationName || "");

  const [form, setForm] = useState({
    placeId: prefilledPlaceId || "",
    days: 5,
    budget: "Medium",
    travelStyle: "Friends",
    interests: ["Food", "Culture"],
  });

  const [interestInput, setInterestInput] = useState("");
  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error
  const [savedTripStatus, setSavedTripStatus] = useState("active");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);

  const [startLocation, setStartLocation] = useState(null);
  const [destinationCoords, setDestinationCoords] = useState(null);

  // Load wishlist destinations on mount
  useEffect(() => {
    async function loadWishlist() {
      try {
        const { data } = await api.get("/wishlist");
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map(mapDestinationDetails);
          setWishlistItems(mapped);
          if (!prefilledPlaceId && !form.placeId) {
            const first = mapped[0];
            setForm((prev) => ({ ...prev, placeId: first.placeId || first.id }));
            setSelectedDestName(first.name || first.title || "Destination");
          }
        } else if (!prefilledPlaceId && !form.placeId) {
          setForm((prev) => ({ ...prev, placeId: staticDestinations[0].id }));
          setSelectedDestName(staticDestinations[0].name);
        }
      } catch (err) {
        console.warn("Could not load wishlist items for itinerary planner:", err);
        if (!prefilledPlaceId && !form.placeId) {
          setForm((prev) => ({ ...prev, placeId: staticDestinations[0].id }));
          setSelectedDestName(staticDestinations[0].name);
        }
      }
    }
    loadWishlist();
  }, [prefilledPlaceId]);

  useEffect(() => {
    if (prefilledPlaceId) {
      setForm((prev) => ({ ...prev, placeId: prefilledPlaceId }));
      if (prefilledDestinationName) setSelectedDestName(prefilledDestinationName);
    }
  }, [prefilledPlaceId, prefilledDestinationName]);

  // Resolve lat/lng for the map
  useEffect(() => {
    async function resolveDestinationCoords() {
      const wish = wishlistItems.find((w) => (w.placeId || w.id) === form.placeId);
      const stat = staticDestinations.find((s) => s.id === form.placeId);
      const source = wish || stat;

      const explicitLat = source?.lat ?? source?.latitude ?? source?.coordinates?.lat;
      const explicitLng = source?.lng ?? source?.longitude ?? source?.coordinates?.lng;
      if (explicitLat != null && explicitLng != null) {
        setDestinationCoords({ name: selectedDestName || source.name, lat: explicitLat, lng: explicitLng });
        return;
      }

      if (!selectedDestName) return;
      try {
        const country = source?.country || "";
        const q = `${selectedDestName}${country ? ", " + country : ""}`;
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`
        );
        const data = await res.json();
        if (data?.[0]) {
          setDestinationCoords({ name: selectedDestName, lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) });
        }
      } catch (err) {
        console.warn("Could not geocode destination for the map:", err);
      }
    }
    resolveDestinationCoords();
  }, [form.placeId, selectedDestName, wishlistItems]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handleDestinationChange = (e) => {
    const pId = e.target.value;
    updateField("placeId", pId);

    const foundWish = wishlistItems.find((w) => (w.placeId || w.id) === pId);
    if (foundWish) {
      setSelectedDestName(foundWish.name || foundWish.title || "Destination");
      return;
    }
    const foundStatic = staticDestinations.find((s) => s.id === pId);
    if (foundStatic) {
      setSelectedDestName(foundStatic.name);
    }
  };

  const handleAddInterest = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = interestInput.trim().replace(/,$/, "");
      if (val && !form.interests.includes(val)) {
        updateField("interests", [...form.interests, val]);
      }
      setInterestInput("");
    }
  };

  const handleRemoveInterest = (tag) => {
    updateField("interests", form.interests.filter((t) => t !== tag));
  };

  const handleSaveTrip = async (targetStatus = "active") => {
    setSaveStatus("saving");
    setSavedTripStatus(targetStatus);
    try {
      const start = new Date(startDate);
      const end = new Date(start);
      end.setDate(start.getDate() + form.days);
      const endDateString = end.toISOString().split("T")[0];

      const destName = selectedDestName || itinerary?.destination || prefilledDestinationName || "Custom";

      const payload = {
        placeId: form.placeId,
        name: `${destName} Trip`,
        startingPoint: startLocation?.name || null,
        startDate: startDate,
        endDate: endDateString,
        daysCount: form.days,
        budget: form.budget,
        travelStyle: form.travelStyle,
        itinerarySummary: itinerary.tripSummary,
        packingEssentials: itinerary.packingEssentials,
        localTips: itinerary.localTips,
        days: itinerary.days,
        status: targetStatus,
      };

      const { data } = await api.post("/trips", payload);

      try {
        const clientSaved = JSON.parse(localStorage.getItem("hamrahi_client_itineraries") || "[]");
        const updatedLocal = [data, ...clientSaved.filter((t) => t._id !== data._id)];
        localStorage.setItem("hamrahi_client_itineraries", JSON.stringify(updatedLocal));
      } catch (e) {
        console.warn("Could not save to localStorage", e);
      }

      setSaveStatus("saved");
    } catch (err) {
      console.error("Failed to save trip:", err);
      setSaveStatus("error");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!startLocation) {
      setError("Please select a starting point to build your itinerary.");
      return;
    }
    if (!form.placeId) {
      setError("Please select a destination to build your itinerary.");
      return;
    }
    setLoading(true);
    setError("");
    setItinerary(null);
    setSaveStatus("idle");

    try {
      const { data } = await api.post("/itinerary/generate", {
        ...form,
        startingPoint: startLocation?.name || null,
        startingCoordinates: startLocation ? { lat: startLocation.lat, lng: startLocation.lng } : null,
      });
      setItinerary(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate itinerary.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-transparent text-[var(--text-primary)] px-5 pb-20 pt-[120px] transition-colors duration-300">
      <div className="mx-auto grid max-w-[1180px] gap-8 lg:grid-cols-[400px_1fr]">
        
        {/* Planning Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm self-start no-print md:p-8"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">AI trip planner</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight">Build itinerary</h1>

          <div className="mt-7 flex flex-col gap-6">
            {/* Destination Selection */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Destination</span>
              
              <div className="relative">
                <select
                  value={form.placeId}
                  onChange={handleDestinationChange}
                  className="w-full appearance-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl px-4 py-3.5 pr-10 text-sm font-bold text-[var(--text-primary)] focus:border-[var(--theme-primary)] focus:outline-none shadow-sm cursor-pointer"
                >
                  {wishlistItems.length > 0 && (
                    <optgroup label="❤️ Wishlisted Destinations">
                      {wishlistItems.map((item) => {
                        const pId = item.placeId || item.id;
                        const nameStr = item.name || item.title || "Destination";
                        const countryStr = item.country || item.subtitle || "";
                        return (
                          <option key={pId} value={pId}>
                            {nameStr} {countryStr ? `(${countryStr})` : ""}
                          </option>
                        );
                      })}
                    </optgroup>
                  )}

                  <optgroup label="🌍 All Destinations">
                    {staticDestinations.map((dest) => (
                      <option key={dest.id} value={dest.id}>
                        {dest.name} ({dest.country})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <i className="pi pi-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[var(--text-secondary)] pointer-events-none" />
              </div>
            </div>

            {/* Days Input */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Days</span>
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl p-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => updateField("days", Math.max(1, form.days - 1))}
                  className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] transition-all active:scale-95 hover:bg-[var(--border-subtle)]/30"
                >
                  <i className="pi pi-minus text-xs" />
                </button>
                <span className="text-lg font-bold text-[var(--text-primary)]">{form.days} days</span>
                <button
                  type="button"
                  onClick={() => updateField("days", Math.min(30, form.days + 1))}
                  className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] transition-all active:scale-95 hover:bg-[var(--border-subtle)]/30"
                >
                  <i className="pi pi-plus text-xs" />
                </button>
              </div>

            {/* Budget Input */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Budget</span>
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl p-1.5 shadow-sm">
                {budgetOptions.map((opt) => {
                  const active = form.budget === opt.value;
                  return (
                    <button
                      type="button"
                      onClick={() => updateField("budget", opt.value)}
                      className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                        active
                          ? "bg-[var(--theme-primary)] text-white shadow-md shadow-[var(--theme-primary)]/10"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-transparent"
                      }`}
                    >
                      <i className="pi pi-minus text-xs" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Travel Style Input */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Travel Style</span>
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl p-1.5 shadow-sm">
                {styleOptions.map((opt) => {
                  const active = form.travelStyle === opt.value;
                  return (
                    <button
                      type="button"
                      onClick={() => updateField("travelStyle", opt.value)}
                      className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                        active
                          ? "bg-[var(--theme-primary)] text-white shadow-md shadow-[var(--theme-primary)]/10"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-transparent"
                      }`}
                    >
                      <i className="pi pi-plus text-xs" />
                    </button>
                  </div>
                )}
                <input
                  type="text"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={handleAddInterest}
                  placeholder="Type interest and press Enter..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl px-4 py-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:border-[var(--theme-primary)] focus:outline-none shadow-sm transition-all"
                />
              </div>

              {/* Preferences Bento Row (Spans full 12, internal 3 cols) */}
              <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
                {/* Budget */}
                <div className="p-6 md:p-8 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/60 dark:bg-black/20 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.06)] hover:bg-[var(--bg-surface-raised)]/80 transition-all duration-500">
                   <h2 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)] mb-6 flex items-center gap-2">
                     <i className="pi pi-wallet text-[10px]" /> Budget
                   </h2>
                   <div className="flex flex-col gap-2.5">
                      {budgetOptions.map((opt) => {
                        const active = form.budget === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateField("budget", opt.value)}
                            className={`w-full text-left px-5 py-3.5 rounded-2xl text-xs font-bold transition-all border ${
                              active 
                                ? "bg-[var(--text-primary)] text-[var(--bg-base)] border-[var(--text-primary)] shadow-md" 
                                : "bg-transparent border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                   </div>
                </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--theme-primary)] py-4 text-sm font-extrabold text-white transition-all active:scale-95 hover:bg-[var(--theme-primary)]/90 disabled:opacity-50 disabled:pointer-events-none shadow-md shadow-[var(--theme-primary)]/15"
          >
            {loading ? (
              <i className="pi pi-spin pi-spinner text-lg animate-spin" />
            ) : (
              <i className="pi pi-sparkles text-sm" />
            )}
            Generate Itinerary
          </button>
        </form>

        {/* Timeline Panel */}
        <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm print-full md:p-8">
          {!itinerary ? (
            <div className="grid min-h-[520px] place-items-center text-center text-[var(--text-secondary)]">
              <div>
                <i className="pi pi-map-marker text-4xl mb-4 block opacity-50 text-[var(--theme-primary)] animate-bounce" />
                <p className="text-sm font-medium">Your generated itinerary will appear here.</p>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {itinerary.destination}
                  </span>
                  <h2 className="mt-2 text-3xl font-extrabold tracking-tight">{itinerary.tripSummary}</h2>
                </div>
                
                <div className="no-print flex flex-wrap items-end gap-2.5">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Start Date</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--theme-primary)]"
                    />
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => handleSaveTrip("active")}
                    disabled={saveStatus === "saving" || saveStatus === "saved"}
                    className="flex items-center gap-1.5 rounded-xl bg-[var(--theme-primary)] px-3.5 py-2.5 text-xs font-bold text-white transition-all hover:bg-[var(--theme-primary)]/90 active:scale-95 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <i className={`pi ${saveStatus === "saved" && savedTripStatus === "active" ? "pi-check" : "pi-play"} text-xs`} />
                    {saveStatus === "saving" ? "Saving..." : saveStatus === "saved" && savedTripStatus === "active" ? "Saved to Active!" : "Save to Active Trips"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveTrip("upcoming")}
                    disabled={saveStatus === "saving" || saveStatus === "saved"}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-[var(--border-subtle)]/30 active:scale-95 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <i className={`pi ${saveStatus === "saved" && savedTripStatus === "upcoming" ? "pi-check" : "pi-calendar"} text-xs`} />
                    {saveStatus === "saving" ? "Saving..." : saveStatus === "saved" && savedTripStatus === "upcoming" ? "Saved to Upcoming!" : "Save to Upcoming"}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl px-3 py-2.5 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-[var(--border-subtle)]/30 active:scale-95 shadow-sm cursor-pointer"
                  >
                    <i className="pi pi-file-pdf text-xs text-red-500" />
                    PDF
                  </button>
                </div>
              </div>
              
              {error && (
                <div className="lg:col-span-12 mt-2 flex items-start gap-3 rounded-2xl bg-red-500/10 border border-red-500/20 p-4 text-xs font-medium text-red-600 dark:text-red-400 backdrop-blur-sm">
                  <i className="pi pi-exclamation-triangle mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </form>

            {/* Immersive Map Container */}
            <div className="mt-12 rounded-[2.5rem] overflow-hidden border border-[var(--border-subtle)] shadow-[0_20px_60px_rgba(0,0,0,0.08)] transform transition-transform duration-700 hover:scale-[1.01] relative z-20 bg-[var(--bg-surface)]">
               <TripMap start={startLocation} destination={destinationCoords} />
               
               {/* Decorative glass overlay on map edges */}
               <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[var(--bg-surface)]/80 to-transparent pointer-events-none z-10 backdrop-blur-[2px]"></div>
               <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[var(--bg-surface)]/80 to-transparent pointer-events-none z-10 backdrop-blur-[2px]"></div>
            </div>

            {/* AI Result Dashboard */}
            {itinerary && (
              <div className="mt-20 pt-16 relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-px bg-gradient-to-r from-transparent via-[var(--border-subtle)] to-transparent" />
                
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
                   {/* Summary Card */}
                   <div className="lg:col-span-8 p-8 md:p-10 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/80 dark:bg-black/30 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_12px_40px_rgba(0,0,0,0.05)] relative overflow-hidden">
                     <div className="absolute -top-24 -right-24 w-64 h-64 bg-[var(--theme-primary)]/10 blur-[60px] rounded-full pointer-events-none"></div>
                     
                     <span className="inline-block py-1 px-3 rounded-full bg-[var(--theme-primary)] text-white text-[10px] font-bold uppercase tracking-widest mb-6 shadow-sm">
                        Generated Plan
                     </span>
                     <h2 className="font-display font-medium text-3xl md:text-5xl leading-[1.1] text-[var(--text-primary)] mb-8 tracking-tight">
                        {itinerary.tripSummary}
                     </h2>
                     
                     <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-6 border-t border-[var(--border-subtle)]">
                        <Metric label="Duration" value={`${form.days} Days`} />
                        <Metric label="Est. Budget" value={itinerary.estimatedBudget} />
                        <Metric label="Best Season" value={itinerary.bestTimeToVisit} />
                     </div>
                   </div>

                   {/* Actions & Packing Card */}
                   <div className="lg:col-span-4 flex flex-col gap-6">
                     <div className="flex-1 p-8 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/80 dark:bg-black/30 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_12px_40px_rgba(0,0,0,0.05)]">
                        <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)] mb-5">Essentials</h3>
                        <ul className="space-y-3">
                          {itinerary.packingEssentials?.slice(0, 5).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-sm font-medium text-[var(--text-primary)]">
                              <i className="pi pi-check-circle text-[var(--theme-primary)] mt-0.5 text-xs" />
                              <span className="leading-snug">{item}</span>
                            </li>
                          ))}
                        </ul>
                     </div>

                     {/* Save / Print Actions */}
                     <div className="p-6 rounded-[2.5rem] bg-[var(--text-primary)] text-[var(--bg-base)] shadow-2xl flex flex-col gap-3">
                        <div className="flex gap-2 w-full">
                          <button
                            type="button"
                            onClick={() => handleSaveTrip("active")}
                            disabled={saveStatus === "saving" || saveStatus === "saved"}
                            className="flex-1 py-3.5 rounded-2xl bg-[var(--theme-primary)] text-white text-xs font-bold transition-all hover:bg-[var(--theme-primary)]/90 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            <i className={`pi ${saveStatus === "saved" && savedTripStatus === "active" ? "pi-check" : "pi-bookmark"} text-xs`} />
                            {saveStatus === "saved" && savedTripStatus === "active" ? "Saved" : "Save Trip"}
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="w-12 shrink-0 rounded-2xl bg-white/10 dark:bg-black/20 hover:bg-white/20 transition-all flex items-center justify-center border border-[var(--bg-base)]/20 text-[var(--bg-base)]"
                            title="Print PDF"
                          >
                            <i className="pi pi-print text-sm" />
                          </button>
                        </div>
                        {saveStatus === "saved" && (
                           <p className="text-center text-[10px] uppercase tracking-widest font-bold text-emerald-400 mt-1 flex items-center justify-center gap-1">
                             <i className="pi pi-check" /> Added to Dashboard
                           </p>
                        )}
                     </div>
                   </div>
                </div>

              {/* Styled Vertical Timeline */}
              <div className="mt-8 relative border-l-2 border-[var(--border-subtle)] pl-6 ml-3 space-y-8">
                {itinerary.days?.map((day) => (
                  <article key={day.day} className="relative group">
                    {/* Timeline Day Circle Indicator */}
                    <div className="absolute -left-[38px] top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--theme-primary)] text-white text-xs font-extrabold shadow-md shadow-[var(--theme-primary)]/20 ring-4 ring-[var(--bg-surface)]">
                      {day.day}
                    </div>
                    
                    <div className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl/45 p-6 shadow-sm transition-all hover:bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl/70 hover:shadow-md">
                      <h3 className="text-xl font-black tracking-tight text-[var(--text-primary)]">
                        {day.title}
                      </h3>
                      
                      <div className="mt-5 space-y-4">
                        {day.activities?.map((activity, index) => (
                          <div key={`${day.day}-${index}`} className="group/item relative rounded-2xl bg-[var(--bg-surface)]/60 border border-[var(--border-subtle)]/40 p-5 transition-all hover:border-[var(--theme-primary)]/20 hover:bg-[var(--bg-surface)]/60 backdrop-blur-xl">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] px-2 py-0.5 rounded-md">
                                {activity.time}
                              </span>
                              <h5 className="text-sm font-bold text-[var(--text-primary)] mb-1.5 leading-snug">
                                {activity.activity}
                              </h5>
                              <p className="text-xs font-medium text-[var(--text-secondary)] leading-relaxed">
                                {activity.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* --- PRINT ONLY LAYOUT --- */}
      {itinerary && (
        <div className="hidden print:block bg-white text-black font-sans py-8 px-4 max-w-4xl mx-auto">
          {/* Header */}
          <div className="border-b-[3px] border-black pb-6 mb-8 flex justify-between items-end">
            <div className="max-w-[70%]">
              <h1 className="text-4xl font-extrabold uppercase tracking-tighter leading-none text-black">
                {itinerary.tripSummary}
              </h1>
              <p className="text-xl font-semibold text-gray-500 mt-3 tracking-tight">
                {startLocation?.name || "Origin"} <span className="mx-2">&rarr;</span> {itinerary.destination}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold text-gray-400 uppercase tracking-[0.2em] text-[10px] mb-1">Prepared By</p>
              <div className="flex items-center justify-end gap-2 text-black">
                <i className="pi pi-compass text-xl" />
                <p className="font-extrabold text-2xl tracking-tighter">HamRahi</p>
              </div>
            </div>
          </div>
          
          {/* Metrics */}
          <div className="grid grid-cols-3 gap-6 mb-10">
            <div className="border-2 border-black p-5 rounded-xl">
               <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Duration</p>
               <p className="text-2xl font-extrabold text-black">{form.days} Days</p>
            </div>
            <div className="border-2 border-black p-5 rounded-xl">
               <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Est. Budget</p>
               <p className="text-2xl font-extrabold text-black">{itinerary.estimatedBudget}</p>
            </div>
            <div className="border-2 border-black p-5 rounded-xl">
               <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Best Season</p>
               <p className="text-2xl font-extrabold text-black">{itinerary.bestTimeToVisit}</p>
            </div>
          </div>

          {/* Packing List */}
          {itinerary.packingEssentials?.length > 0 && (
            <div className="mb-12 border-2 border-black p-6 rounded-xl bg-gray-50">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 text-black border-b border-gray-300 pb-3">Packing Essentials</h2>
              <ul className="grid grid-cols-2 gap-y-3 gap-x-6 text-sm font-semibold text-gray-800">
                 {itinerary.packingEssentials.map(item => (
                   <li key={item} className="flex items-start gap-2">
                     <span className="text-black">&bull;</span> {item}
                   </li>
                 ))}
              </ul>
            </div>
          )}

          {/* Daily Schedule */}
          <div>
            <h2 className="text-3xl font-extrabold uppercase tracking-tighter mb-8 border-b-[3px] border-black pb-3 text-black">Daily Itinerary</h2>
            <div className="space-y-10">
              {itinerary.days?.map(day => (
                <div key={day.day} className="break-inside-avoid">
                   <div className="flex items-center gap-4 mb-5">
                     <span className="bg-black text-white px-4 py-1.5 font-extrabold text-sm uppercase tracking-wider rounded-lg">
                       {String(day.day).toLowerCase().startsWith('day') ? day.day : `Day ${String(day.day).padStart(2, "0")}`}
                     </span>
                     <h3 className="text-2xl font-extrabold text-black tracking-tight">{day.title}</h3>
                   </div>
                   <table className="w-full text-left border-collapse table-fixed">
                     <tbody>
                       {day.activities?.map((act, i) => (
                         <tr key={i} className="border-t border-gray-200">
                           <td className="py-4 pr-6 align-top w-40">
                              <span className="font-extrabold text-black text-[11px] uppercase tracking-[0.2em] bg-gray-100 px-3 py-1 rounded-md">
                                {act.time}
                              </span>
                           </td>
                           <td className="py-4 pr-6 align-top font-bold text-lg text-black leading-tight">{act.activity}</td>
                           <td className="py-4 align-top text-gray-600 text-sm font-medium leading-relaxed w-1/2">{act.description}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-16 pt-8 border-t border-gray-200 text-center">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">End of Itinerary</p>
          </div>
        </div>
      )}
    </>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl/50 p-4">
      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">{label}</span>
      <p className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]">{value || "Not available"}</p>
    </div>
  );
}