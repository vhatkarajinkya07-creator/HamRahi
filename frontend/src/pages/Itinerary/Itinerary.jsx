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
    <>
      <style>{`
        @media print {
          @page { margin: 1.5cm; }
          body, html { background-color: #ffffff !important; }
        }
      `}</style>

      {/* --- WEB UI --- */}
      <div className="print:hidden">
        <section className="relative min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] px-4 sm:px-6 lg:px-8 pb-32 pt-28 overflow-hidden font-sans">
          {/* Immersive Glassmorphic Background Elements */}
          <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[var(--theme-primary)] opacity-[0.08] blur-[140px] pointer-events-none mix-blend-screen" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-orange-500 opacity-[0.05] blur-[120px] pointer-events-none mix-blend-screen" />
          <div className="absolute top-[30%] right-[20%] w-[30vw] h-[30vw] rounded-full bg-purple-500 opacity-[0.04] blur-[100px] pointer-events-none mix-blend-screen" />

          <div className="relative z-10 mx-auto max-w-[1200px]">
            <div className="pt-8 print:hidden"></div>

            {/* Bento Grid Form */}
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 mb-12">
              {/* Route Card (Spans 8 cols) */}
              <div className="lg:col-span-8 p-6 md:p-8 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/60 dark:bg-black/20 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_8px_32px_rgba(0,0,0,0.04)] relative overflow-visible group transition-all duration-500 hover:shadow-[0_16px_48px_rgba(0,0,0,0.06)] hover:bg-[var(--bg-surface-raised)]/80">
                <h2 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)] mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-primary)]"></span> Route Selection
                </h2>
                <div className="flex flex-col md:flex-row gap-6 relative">
                  <div className="flex-1">
                    <LocationInput
                      variant="panel"
                      value={startLocation}
                      onChange={setStartLocation}
                      label="Starting From"
                      placeholder="Where does it begin?"
                      icon="pi-send"
                    />
                  </div>
                  <div className="hidden md:flex flex-col justify-center items-center shrink-0 relative px-2">
                    <div className="w-8 h-8 rounded-full border border-[var(--border-subtle)] flex items-center justify-center bg-[var(--bg-base)] shadow-sm z-10 text-[var(--text-secondary)]">
                      <i className="pi pi-arrow-right text-[10px]" />
                    </div>
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-[var(--border-subtle)] -z-10" />
                  </div>
                  <div className="flex-1">
                    <LocationInput
                      variant="panel"
                      value={destinationCoords || { name: selectedDestName }}
                      onChange={(loc) => {
                        setDestinationCoords(loc);
                        setSelectedDestName(loc.name);
                        if (loc.placeId) {
                          updateField("placeId", loc.placeId);
                        }
                      }}
                      label="Destination"
                      placeholder="Where to?"
                      icon="pi-map-marker"
                    />
                  </div>
                </div>
              </div>

              {/* Duration & Generate (Spans 4 cols) */}
              <div className="lg:col-span-4 p-6 md:p-8 rounded-[2.5rem] bg-gradient-to-br from-[var(--theme-primary)]/10 to-transparent dark:from-[var(--theme-primary)]/20 backdrop-blur-2xl border border-[var(--theme-primary)]/20 shadow-[0_8px_32px_rgba(0,0,0,0.04)] flex flex-col justify-between group hover:border-[var(--theme-primary)]/40 transition-all duration-500">
                <div>
                  <h2 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--theme-primary)] mb-6 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-primary)]"></span> Duration
                  </h2>
                  <div className="flex items-center justify-between bg-[var(--bg-surface)]/80 dark:bg-black/40 rounded-[1.5rem] p-3 border border-[var(--border-subtle)] shadow-inner">
                    <button
                      type="button"
                      onClick={() => updateField("days", Math.max(1, form.days - 1))}
                      className="w-10 h-10 rounded-xl bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--theme-primary)] hover:text-white transition-all active:scale-95 shadow-sm"
                    >
                      <i className="pi pi-minus text-xs" />
                    </button>
                    <div className="flex flex-col items-center">
                      <span className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] leading-none">{form.days}</span>
                      <span className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)] mt-1 font-semibold">Days</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateField("days", Math.min(30, form.days + 1))}
                      className="w-10 h-10 rounded-xl bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--theme-primary)] hover:text-white transition-all active:scale-95 shadow-sm"
                    >
                      <i className="pi pi-plus text-xs" />
                    </button>
                  </div>
                </div>
                
                <button
                  type="submit"
                  disabled={loading || !startLocation || !form.placeId}
                  className="mt-8 w-full py-4 rounded-2xl bg-[var(--theme-primary)] text-white text-sm font-bold tracking-wide shadow-[0_8px_24px_rgba(59,130,246,0.25)] hover:shadow-[0_12px_32px_rgba(59,130,246,0.35)] hover:-translate-y-0.5 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex justify-center items-center gap-2 relative overflow-hidden"
                >
                  {loading ? (
                    <i className="pi pi-spin pi-spinner text-lg" />
                  ) : (
                    <>
                      <i className="pi pi-sparkles" />
                      <span>Build Itinerary</span>
                    </>
                  )}
                </button>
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

                {/* Travel Style */}
                <div className="p-6 md:p-8 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/60 dark:bg-black/20 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.06)] hover:bg-[var(--bg-surface-raised)]/80 transition-all duration-500">
                   <h2 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)] mb-6 flex items-center gap-2">
                     <i className="pi pi-users text-[10px]" /> Travel Style
                   </h2>
                   <div className="grid grid-cols-2 gap-2.5">
                      {styleOptions.map((opt) => {
                        const active = form.travelStyle === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateField("travelStyle", opt.value)}
                            className={`w-full py-4 rounded-2xl text-xs font-bold transition-all border flex justify-center items-center ${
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

                {/* Interests */}
                <div className="p-6 md:p-8 rounded-[2.5rem] bg-[var(--bg-surface-raised)]/60 dark:bg-black/20 backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.06)] hover:bg-[var(--bg-surface-raised)]/80 transition-all duration-500 flex flex-col">
                   <h2 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)] mb-6 flex items-center gap-2">
                     <i className="pi pi-heart text-[10px]" /> Interests
                   </h2>
                   <div className="flex-1 flex flex-col justify-between gap-4">
                      <div className="flex flex-wrap gap-2 content-start">
                        {form.interests.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text-primary)]/5 dark:bg-white/10 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => handleRemoveInterest(tag)}
                              className="hover:text-red-500 transition-colors ml-1"
                              aria-label={`Remove interest ${tag}`}
                            >
                              <i className="pi pi-times text-[9px]" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={interestInput}
                        onChange={(e) => setInterestInput(e.target.value)}
                        onKeyDown={handleAddInterest}
                        placeholder="Add interest & press Enter..."
                        className="w-full mt-auto rounded-xl border-b-2 border-dashed border-[var(--border-subtle)] bg-transparent px-2 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:border-[var(--theme-primary)] focus:outline-none transition-all font-medium"
                      />
                   </div>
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

                {/* Masonry-style Grid for Days */}
                <div className="mb-12">
                  <h3 className="text-center font-display text-2xl mb-10 font-medium text-[var(--text-primary)] tracking-tight">Your Daily Blueprint</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-max items-start">
                    {itinerary.days?.map((day, dIndex) => (
                      <article
                        key={day.day}
                        className="p-7 rounded-[2rem] bg-[var(--bg-surface-raised)]/70 dark:bg-black/20 backdrop-blur-xl border border-[var(--border-subtle)] shadow-[0_8px_30px_rgba(0,0,0,0.03)] hover:-translate-y-1 transition-transform duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] group"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <span className="inline-flex py-1 px-3 rounded-full bg-[var(--text-primary)]/5 text-[var(--text-primary)] text-[10px] font-extrabold uppercase tracking-widest border border-[var(--border-subtle)]">
                            {String(day.day).toLowerCase().startsWith('day') 
                              ? day.day 
                              : `Day ${String(day.day).padStart(2, "0")}`}
                          </span>
                          <div className="w-8 h-8 rounded-full border border-[var(--border-subtle)] flex items-center justify-center bg-[var(--bg-surface)] text-[var(--text-secondary)] opacity-50 group-hover:opacity-100 transition-opacity">
                             <span className="font-mono text-xs">{dIndex + 1}</span>
                          </div>
                        </div>
                        
                        <h4 className="font-display text-xl font-medium tracking-tight text-[var(--text-primary)] mb-6 leading-snug">
                          {day.title}
                        </h4>

                        <div className="space-y-4 relative before:absolute before:inset-y-2 before:left-[5px] before:w-px before:bg-gradient-to-b before:from-[var(--theme-primary)]/50 before:to-transparent">
                          {day.activities?.map((activity, index) => (
                            <div key={index} className="relative pl-6">
                              <div className="absolute left-0 top-1.5 w-[11px] h-[11px] rounded-full bg-[var(--bg-surface-raised)] border-2 border-[var(--theme-primary)]" />
                              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[var(--theme-primary)] mb-1">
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
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--text-secondary)]">{label}</span>
      <span className="text-sm md:text-base font-bold text-[var(--text-primary)]">{value || "—"}</span>
    </div>
  );
}