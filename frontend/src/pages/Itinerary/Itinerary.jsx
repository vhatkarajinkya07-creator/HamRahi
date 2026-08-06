// Itinerary.jsx
import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { destinations as staticDestinations } from "../../data/destinations";
import { mapDestinationDetails } from "../../services/destinationMapper";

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

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handleDestinationChange = (e) => {
    const pId = e.target.value;
    updateField("placeId", pId);
    
    // Find name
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
        startDate: startDate,
        endDate: endDateString,
        daysCount: form.days,
        budget: form.budget,
        travelStyle: form.travelStyle,
        itinerarySummary: itinerary.tripSummary,
        packingEssentials: itinerary.packingEssentials,
        localTips: itinerary.localTips,
        days: itinerary.days,
        status: targetStatus
      };

      const { data } = await api.post("/trips", payload);

      // Store in client-side localStorage as well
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
    if (!form.placeId) {
      setError("Please select a destination to build your itinerary.");
      return;
    }
    setLoading(true);
    setError("");
    setItinerary(null);
    setSaveStatus("idle");

    try {
      const { data } = await api.post("/itinerary/generate", form);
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
            </div>

            {/* Budget Input */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Budget</span>
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl p-1.5 shadow-sm">
                {budgetOptions.map((opt) => {
                  const active = form.budget === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField("budget", opt.value)}
                      className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                        active
                          ? "bg-[var(--theme-primary)] text-white shadow-md shadow-[var(--theme-primary)]/10"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-transparent"
                      }`}
                    >
                      {opt.label}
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
                      key={opt.value}
                      type="button"
                      onClick={() => updateField("travelStyle", opt.value)}
                      className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                        active
                          ? "bg-[var(--theme-primary)] text-white shadow-md shadow-[var(--theme-primary)]/10"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-transparent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interests Input */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Interests</span>
              <div className="flex flex-col gap-2">
                {form.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.interests.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/20 px-3 py-1 text-xs font-semibold text-[var(--theme-primary)]"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveInterest(tag)}
                          className="hover:text-red-500 font-bold ml-0.5 inline-flex items-center justify-center w-3 h-3 rounded-full"
                          aria-label={`Remove interest ${tag}`}
                        >
                          <i className="pi pi-times text-[8px]" />
                        </button>
                      </span>
                    ))}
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
            </div>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200/50 bg-red-50/50 p-4 text-xs font-semibold text-red-600 dark:border-red-950/30 dark:bg-red-950/20 dark:text-red-400">
              <i className="pi pi-exclamation-circle mt-0.5 text-sm shrink-0" />
              <span>{error}</span>
            </div>
          )}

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

              {saveStatus === "saved" && (
                <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-bold text-emerald-600 dark:text-emerald-400 no-print">
                  <div className="flex items-center gap-2">
                    <i className="pi pi-check-circle text-base" />
                    <span>Itinerary saved successfully! View it under your Dashboard active trips.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-emerald-500 active:scale-95 shadow-sm shrink-0 cursor-pointer"
                  >
                    Go to Active Trips →
                  </button>
                </div>
              )}

              <div className="mt-6 grid gap-4 md:grid-cols-2 no-print">
                <Info label="Estimated Budget" value={itinerary.estimatedBudget} />
                <Info label="Best Time to Visit" value={itinerary.bestTimeToVisit} />
              </div>

              {itinerary.packingEssentials?.length > 0 && (
                <div className="mt-6 no-print rounded-2xl bg-[var(--bg-surface-raised)]/60 p-5 border border-[var(--border-subtle)] shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
                    <i className="pi pi-briefcase text-sm text-[var(--theme-primary)]" />
                    Packing Essentials
                  </span>
                  <ul className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-sm text-[var(--text-primary)]">
                    {itinerary.packingEssentials.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2.5 font-medium">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                          <i className="pi pi-check text-[10px]" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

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
                            </div>
                            <h4 className="mt-2.5 text-base font-extrabold text-[var(--text-primary)]">
                              {activity.activity}
                            </h4>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                              {activity.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/60 backdrop-blur-xl/50 p-4">
      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">{label}</span>
      <p className="mt-1 text-[15px] font-semibold text-[var(--text-primary)]">{value || "Not available"}</p>
    </div>
  );
}
