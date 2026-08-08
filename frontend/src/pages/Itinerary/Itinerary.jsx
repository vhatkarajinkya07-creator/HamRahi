import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../services/api";
import LocationInput from "./LocationInput";
import TripMap from "./TripMap";
import BudgetCurrencyCard from "../../components/CurrencyWidget/BudgetCurrencyCard";
import CurrencyWidget from "../../components/CurrencyWidget/CurrencyWidget";

const staticDestinations = [
  { id: "ChIJD7fiBh9u5kcRYJSMaMOCCwQ", name: "Paris", country: "France" },
  { id: "ChIJOwg_06VPwokRYv534QaPC8g", name: "New York", country: "USA" },
  { id: "ChIJVXealLU_xkcRja_bNdHAAMs", name: "Tokyo", country: "Japan" },
  { id: "ChIJbU60yXAWrjsR4E9-UejD3_g", name: "Bali", country: "Indonesia" },
  { id: "ChIJu46S-ZZhLxMROG5lkwZ3D7k", name: "Cape Town", country: "South Africa" },
  { id: "ChIJiQNsRzD40A0RiB4z2tK1-W4", name: "Tromsø", country: "Norway" },
];

const TRAVEL_STYLES = [
  { id: "solo", label: "Solo", icon: "pi-user" },
  { id: "couple", label: "Couple", icon: "pi-heart" },
  { id: "family", label: "Family", icon: "pi-users" },
  { id: "friends", label: "Friends", icon: "pi-star" },
];

const BUDGETS = [
  { id: "low", label: "Budget", icon: "pi-wallet" },
  { id: "medium", label: "Moderate", icon: "pi-money-bill" },
  { id: "high", label: "Luxury", icon: "pi-crown" },
];

export default function Itinerary() {
  const { search, state } = useLocation();
  const navigate = useNavigate();

  // Multi-step Wizard State
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Data States
  const [wishlistItems, setWishlistItems] = useState([]);
  const [itinerary, setItinerary] = useState(null);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [savedTripStatus, setSavedTripStatus] = useState(null);

  // Form States
  const [startLocation, setStartLocation] = useState(null);
  const [destinationLocation, setDestinationLocation] = useState(null);
  const [form, setForm] = useState({
    placeId: "",
    days: 3,
    budget: "medium",
    travelStyle: "couple",
    interests: [],
  });
  const [interestInput, setInterestInput] = useState("");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });

  // Fetch Wishlist Items for Destination Dropdown
  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        const { data } = await api.get("/wishlist");
        if (data.items) {
          setWishlistItems(data.items);
        }
      } catch (err) {
        console.warn("Could not fetch wishlist for itinerary planner", err);
      }
    };
    fetchWishlist();
  }, []);

  const [injectedDestination, setInjectedDestination] = useState(null);

  // Pre-fill from URL params or React Router state
  useEffect(() => {
    const params = new URLSearchParams(search);
    const destIdFromSearch = params.get("destination");
    const destIdFromState = state?.placeId;
    const destNameFromState = state?.destinationName;

    const finalPlaceId = destIdFromState || destIdFromSearch;
    const qPlaceId = destIdFromState || destIdFromSearch;
    const qPlaceName = destNameFromState;
    
    if (qPlaceId) {
        setForm((prev) => ({ ...prev, placeId: qPlaceId }));
        if (qPlaceName) {
           setDestinationLocation({ name: qPlaceName, placeId: qPlaceId });
        }
      }
      
      // If we have a name from state that isn't statically known, inject it
      if (destNameFromState) {
        setInjectedDestination({
          id: finalPlaceId,
          name: destNameFromState,
          country: "Selected"
        });
      }
      
      // Do not auto-skip to step 2 if start location is not picked
  }, [search, state]);

  // Derived Coordinates for Map
  const destinationCoords = React.useMemo(() => {
    // 1. If we have coordinates from the generated itinerary, use those
    if (itinerary?.destinationCoordinates) {
      return {
        lat: itinerary.destinationCoordinates.latitude || itinerary.destinationCoordinates.lat,
        lng: itinerary.destinationCoordinates.longitude || itinerary.destinationCoordinates.lng,
      };
    }

    // 2. Use destinationLocation from LocationInput if available
    if (destinationLocation && destinationLocation.lat && destinationLocation.lng) {
      return { lat: destinationLocation.lat, lng: destinationLocation.lng };
    }

    // 3. Otherwise try local state / wishlist
    if (!form.placeId) return null;
    const fromWishlist = wishlistItems.find(
      (i) => i.placeId === form.placeId || i.id === form.placeId
    );
    if (fromWishlist && fromWishlist.coordinates) return fromWishlist.coordinates;
    
    // 4. Hardcoded static coords if missing
    const staticMap = {
      "ChIJD7fiBh9u5kcRYJSMaMOCCwQ": { lat: 48.8566, lng: 2.3522 },
      "ChIJOwg_06VPwokRYv534QaPC8g": { lat: 40.7128, lng: -74.006 },
      "ChIJVXealLU_xkcRja_bNdHAAMs": { lat: 35.6762, lng: 139.6503 },
      "ChIJbU60yXAWrjsR4E9-UejD3_g": { lat: -8.4095, lng: 115.1889 },
      "ChIJu46S-ZZhLxMROG5lkwZ3D7k": { lat: -33.9249, lng: 18.4241 },
      "ChIJiQNsRzD40A0RiB4z2tK1-W4": { lat: 69.6492, lng: 18.9553 },
    };
    return staticMap[form.placeId] || { lat: 20, lng: 0 };
  }, [form.placeId, wishlistItems, itinerary, destinationLocation]);

  const handleInterestKeyDown = (e) => {
    if (e.key === "Enter" && interestInput.trim()) {
      e.preventDefault();
      if (!form.interests.includes(interestInput.trim())) {
        setForm((prev) => ({ ...prev, interests: [...prev.interests, interestInput.trim()] }));
      }
      setInterestInput("");
    }
  };

  const removeInterest = (index) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.filter((_, i) => i !== index),
    }));
  };

  const handleGenerate = async () => {
    if (!startLocation || (!form.placeId && !destinationLocation)) {
      setError("Please ensure both origin and destination are selected.");
      return;
    }
    
    setLoading(true);
    setError("");
    setSaveStatus("idle");

    try {
      const { data } = await api.post("/itinerary/generate", {
        ...form,
        placeId: destinationLocation?.placeId || form.placeId,
        destinationName: destinationLocation?.name || "",
        destinationCoordinates: destinationLocation ? { lat: destinationLocation.lat, lng: destinationLocation.lng } : null,
        startingPoint: startLocation?.name || "",
        startingCoordinates: { lat: startLocation.lat, lng: startLocation.lng },
      });
      setItinerary(data);
      setStep(4); // Dashboard Step
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate itinerary.");
      setStep(1); // Return to start if error
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTrip = async (statusType) => {
    if (!itinerary) return;
    setSaveStatus("saving");
    try {
      const payload = {
        placeId: form.placeId,
        name: `${itinerary.destination} Adventure`,
        destination: itinerary.destination,
        startDate: startDate,
        endDate: new Date(new Date(startDate).getTime() + (form.days - 1) * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        status: statusType,
        startLocation: startLocation,
        destinationCoordinates: destinationCoords,
        daysCount: form.days,
        budget: form.budget,
        travelStyle: form.travelStyle,
        itinerarySummary: itinerary.tripSummary,
        packingEssentials: itinerary.packingEssentials || [],
        localTips: itinerary.localTips || [],
        days: (itinerary.days || []).map((d, i) => ({ ...d, day: i }))
      };
      const { data } = await api.post("/trips", payload);
      setSavedTripStatus(statusType);
      
      try {
        const clientSaved = JSON.parse(localStorage.getItem("humrahi_client_itineraries") || "[]");
        const updatedLocal = [data, ...clientSaved.filter((t) => t._id !== data._id)];
        localStorage.setItem("humrahi_client_itineraries", JSON.stringify(updatedLocal));
      } catch (e) {
        console.warn("Could not save to localStorage", e);
      }
      setSaveStatus("saved");
    } catch (err) {
      console.error("Failed to save trip:", err);
      setSaveStatus("error");
    }
  };

  // V2 UI Components
  const WizardCard = ({ children }) => (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -30, scale: 0.95 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-2xl mx-auto rounded-[32px] border border-white/20 bg-white/10 dark:bg-black/40 backdrop-blur-3xl p-8 md:p-12 shadow-[0_32px_64px_rgba(0,0,0,0.2)] relative overflow-hidden mt-12"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[var(--theme-primary)] to-[var(--color-violet)] opacity-50" />
      <div className="absolute -top-32 -right-32 w-64 h-64 bg-[var(--theme-primary)]/20 blur-[100px] rounded-full pointer-events-none" />
      {children}
    </motion.div>
  );

  return (
    <div className="min-h-screen pt-[120px] pb-20 px-4 md:px-8 bg-transparent text-[var(--text-primary)]">
      <AnimatePresence mode="wait">
        
        {/* STEP 1: LOCATIONS */}
        {step === 1 && !loading && (
          <WizardCard key="step1">
            <h2 className="text-4xl font-extrabold tracking-tight mb-2">Where to?</h2>
            <p className="text-[var(--text-secondary)] mb-10">Let's set your departure and dream destination.</p>
            
            <div className="space-y-8 relative">
              <div className="absolute left-6 top-10 bottom-10 w-0.5 bg-[var(--border-subtle)] hidden sm:block" />
              
              <div className="relative z-20">
                <LocationInput
                  value={startLocation}
                  onChange={setStartLocation}
                  label="1. Departure"
                  placeholder="City or Airport..."
                  icon="pi-send"
                />
              </div>

              <div className="relative z-10 pt-2">
                <LocationInput
                  value={destinationLocation}
                  onChange={(loc) => {
                    setDestinationLocation(loc);
                    setForm(prev => ({ ...prev, placeId: loc?.placeId || "" }));
                  }}
                  label="2. Destination"
                  placeholder="Where do you want to go?"
                  icon="pi-map-marker"
                />
              </div>
            </div>

            {error && <p className="text-red-500 font-bold text-sm mt-6 text-center">{error}</p>}

            <div className="mt-12 flex justify-end">
              <button
                onClick={() => { if(startLocation && (destinationLocation || form.placeId)) setStep(2); else setError("Select both locations"); }}
                className="bg-[var(--theme-primary)] text-white px-8 py-3.5 rounded-full font-bold shadow-lg hover:shadow-[var(--theme-primary)]/40 hover:-translate-y-0.5 transition-all flex items-center gap-2"
              >
                Next <i className="pi pi-arrow-right text-sm" />
              </button>
            </div>
          </WizardCard>
        )}

        {/* STEP 2: DATES */}
        {step === 2 && !loading && (
          <WizardCard key="step2">
            <button onClick={() => setStep(1)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-6 flex items-center gap-2 text-sm font-bold transition-colors">
              <i className="pi pi-arrow-left" /> Back
            </button>
            <h2 className="text-4xl font-extrabold tracking-tight mb-2">How long?</h2>
            <p className="text-[var(--text-secondary)] mb-10">Select your ideal trip duration.</p>
            
            <div className="flex flex-col items-center py-8">
              <span className="text-[8rem] font-black leading-none bg-clip-text text-transparent bg-gradient-to-b from-[var(--text-primary)] to-[var(--text-secondary)] opacity-90 tracking-tighter">
                {form.days}
              </span>
              <span className="text-xl font-bold text-[var(--text-secondary)] uppercase tracking-widest mt-2">Days</span>
              
              <div className="flex items-center gap-8 mt-12">
                <button
                  onClick={() => setForm(f => ({ ...f, days: Math.max(1, f.days - 1) }))}
                  className="w-14 h-14 rounded-full border-2 border-[var(--border-subtle)] flex items-center justify-center text-xl hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-base)] transition-all active:scale-90"
                >
                  <i className="pi pi-minus" />
                </button>
                <div className="w-48 h-2 bg-[var(--border-subtle)] rounded-full overflow-hidden relative">
                  <motion.div 
                    className="absolute top-0 left-0 h-full bg-[var(--theme-primary)]"
                    initial={{ width: 0 }}
                    animate={{ width: `${(form.days / 14) * 100}%` }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  />
                </div>
                <button
                  onClick={() => setForm(f => ({ ...f, days: Math.min(14, f.days + 1) }))}
                  className="w-14 h-14 rounded-full border-2 border-[var(--border-subtle)] flex items-center justify-center text-xl hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-base)] transition-all active:scale-90"
                >
                  <i className="pi pi-plus" />
                </button>
              </div>
            </div>

            <div className="mt-8">
              <CurrencyWidget 
                isCustomTrip={true}
                startCountry={startLocation?.country || startLocation?.name || "India"}
                destinationCountry={destinationLocation?.country || injectedDestination?.country || destinationLocation?.name || form.placeId}
                startLat={startLocation?.lat}
                startLon={startLocation?.lng}
                destLat={destinationLocation?.lat}
                destLon={destinationLocation?.lng}
              />
            </div>

            <div className="mt-12 flex justify-end">
              <button
                onClick={() => setStep(3)}
                className="bg-[var(--theme-primary)] text-white px-8 py-3.5 rounded-full font-bold shadow-lg hover:shadow-[var(--theme-primary)]/40 hover:-translate-y-0.5 transition-all flex items-center gap-2"
              >
                Next <i className="pi pi-arrow-right text-sm" />
              </button>
            </div>
          </WizardCard>
        )}

        {/* STEP 3: VIBES */}
        {step === 3 && !loading && (
          <WizardCard key="step3">
            <button onClick={() => setStep(2)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-6 flex items-center gap-2 text-sm font-bold transition-colors">
              <i className="pi pi-arrow-left" /> Back
            </button>
            <h2 className="text-4xl font-extrabold tracking-tight mb-2">Your Vibe?</h2>
            <p className="text-[var(--text-secondary)] mb-8">Personalize your itinerary with your travel style.</p>
            
            <div className="space-y-8">
              {/* Travel Style */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block mb-3">Who's going?</span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {TRAVEL_STYLES.map(style => (
                    <button
                      key={style.id}
                      onClick={() => setForm({ ...form, travelStyle: style.id })}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all ${
                        form.travelStyle === style.id 
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] scale-[1.02] shadow-md' 
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/50 hover:bg-[var(--bg-surface-raised)] hover:border-[var(--text-secondary)]'
                      }`}
                    >
                      <i className={`pi ${style.icon} text-2xl mb-2`} />
                      <span className="text-sm font-bold">{style.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Budget */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block mb-3">Budget Tier</span>
                <div className="grid grid-cols-3 gap-3">
                  {BUDGETS.map(budget => (
                    <button
                      key={budget.id}
                      onClick={() => setForm({ ...form, budget: budget.id })}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all ${
                        form.budget === budget.id 
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] scale-[1.02] shadow-md' 
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/50 hover:bg-[var(--bg-surface-raised)] hover:border-[var(--text-secondary)]'
                      }`}
                    >
                      <i className={`pi ${budget.icon} text-xl mb-2`} />
                      <span className="text-sm font-bold">{budget.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interests */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block mb-3">Specific Interests (Optional)</span>
                <input
                  type="text"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={handleInterestKeyDown}
                  placeholder="e.g. Hiking, Museums, Vegan food... (Press Enter)"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)]/80 backdrop-blur-xl px-4 py-3.5 text-sm font-bold text-[var(--text-primary)] focus:border-[var(--theme-primary)] focus:outline-none shadow-sm"
                />
                {form.interests.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {form.interests.map((interest, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--theme-primary)]/20 text-[var(--text-primary)] text-xs font-bold border border-[var(--theme-primary)]/30">
                        {interest}
                        <button onClick={() => removeInterest(i)} className="hover:text-red-400 transition-colors">
                          <i className="pi pi-times text-[10px]" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-12">
              <button
                onClick={handleGenerate}
                className="w-full bg-[var(--text-primary)] text-[var(--bg-base)] px-8 py-4 rounded-full font-black text-lg shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 overflow-hidden relative group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--theme-primary)] to-[var(--color-violet)] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="relative z-10 flex items-center gap-2 group-hover:text-white transition-colors">
                  <i className="pi pi-sparkles" /> Generate My Trip
                </span>
              </button>
            </div>
          </WizardCard>
        )}

        {/* LOADING STATE */}
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-base)]/80 backdrop-blur-md"
          >
            <div className="flex flex-col items-center">
              <div className="w-24 h-24 relative flex items-center justify-center mb-8">
                <motion.div 
                  className="absolute inset-0 rounded-full border-4 border-transparent border-t-[var(--theme-primary)]"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <motion.div 
                  className="absolute inset-2 rounded-full border-4 border-transparent border-b-[var(--color-violet)]"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                />
                <i className="pi pi-compass text-3xl text-[var(--text-primary)] opacity-80" />
              </div>
              <motion.h3 
                className="text-2xl font-black tracking-tight"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                Crafting your perfect itinerary...
              </motion.h3>
              <p className="text-[var(--text-secondary)] mt-2 font-medium">Analyzing {form.days} days of activities in {wishlistItems.find(i => i.placeId === form.placeId)?.name || 'your destination'}</p>
            </div>
          </motion.div>
        )}

        {/* STEP 4: THE V2 DASHBOARD */}
        {step === 4 && itinerary && !loading && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-[1400px] mx-auto no-print"
          >
            {/* Dashboard Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <button onClick={() => setStep(1)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-4 flex items-center gap-2 text-sm font-bold transition-colors w-fit">
                  <i className="pi pi-refresh" /> Plan a new trip
                </button>
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter leading-none mb-4 line-clamp-3">{itinerary.tripSummary}</h1>
                <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1.5"><i className="pi pi-map-marker text-[var(--theme-primary)]" /> {startLocation?.name} to {itinerary.destination}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--border-subtle)]" />
                  <span className="flex items-center gap-1.5"><i className="pi pi-calendar text-[var(--color-violet)]" /> {form.days} Days</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--border-subtle)]" />
                  <span className="flex items-center gap-1.5 capitalize"><i className="pi pi-users text-green-500" /> {form.travelStyle}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 bg-white/5 dark:bg-black/20 p-2 rounded-2xl backdrop-blur-xl border border-white/10 shadow-lg">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-xl border border-transparent bg-white/10 dark:bg-black/40 px-3 py-2 text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--theme-primary)]"
                />
                <button
                  onClick={() => handleSaveTrip("active")}
                  disabled={saveStatus === "saving"}
                  className="flex items-center gap-2 rounded-xl bg-[var(--theme-primary)] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[var(--theme-primary)]/90 active:scale-95 shadow-md disabled:opacity-50"
                >
                  <i className="pi pi-play" /> {saveStatus === "saving" ? "Saving..." : "Start Trip"}
                </button>
                <button
                  onClick={() => handleSaveTrip("upcoming")}
                  disabled={saveStatus === "saving"}
                  className="flex items-center gap-2 rounded-xl bg-white/10 dark:bg-black/40 px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-white/20 active:scale-95 shadow-sm disabled:opacity-50"
                >
                  <i className="pi pi-calendar-plus" /> Save
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 rounded-xl bg-white/10 dark:bg-black/40 px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-white/20 active:scale-95 shadow-sm"
                >
                  <i className="pi pi-print" />
                </button>
              </div>
            </div>
            
            {/* Currency & Budget Card */}
            <div className="mb-8 flex justify-start">
              <BudgetCurrencyCard 
                budgetTier={form.budget} 
                startCountry={startLocation?.country || startLocation?.name || "India"}
                destinationCountry={destinationLocation?.country || wishlistItems.find(i => i.placeId === form.placeId)?.country || injectedDestination?.country || itinerary.destination} 
              />
            </div>

            {/* Main Layout: Horizontal Scroll Timeline + Map */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_450px] gap-8">
              
              {/* Left Column: Horizontal Day Cards */}
              <div className="w-full overflow-x-auto pb-8 snap-x snap-mandatory hide-scrollbar">
                <div className="flex gap-6 w-max px-2">
                  {itinerary.days?.map((day, i) => (
                    <motion.div 
                      initial={{ opacity: 0, x: 50 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      key={day.day} 
                      className="w-[380px] snap-center shrink-0 rounded-[32px] bg-white/40 dark:bg-black/40 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-6 flex flex-col h-[600px] shadow-2xl relative overflow-hidden group"
                    >
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--theme-primary)]/10 blur-[50px] rounded-full" />
                      
                      {/* Day Header */}
                      <div className="flex items-center gap-4 mb-6 relative z-10">
                        <div className="w-14 h-14 rounded-2xl bg-[var(--theme-primary)] text-white flex flex-col items-center justify-center font-black shadow-lg shadow-[var(--theme-primary)]/30">
                          <span className="text-[10px] uppercase tracking-widest opacity-80 leading-none mb-1">Day</span>
                          <span className="text-xl leading-none">{String(day.day).replace(/\D/g,'') || (i+1)}</span>
                        </div>
                        <h3 className="text-xl font-bold tracking-tight leading-snug flex-1">{day.title}</h3>
                      </div>

                      {/* Activities Scroll Area */}
                      <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar relative z-10">
                        {day.activities?.map((act, actIdx) => (
                          <div key={actIdx} className="bg-white/50 dark:bg-black/50 border border-white/30 dark:border-white/10 rounded-2xl p-4 transition-colors hover:bg-white/80 dark:hover:bg-black/80">
                            <span className="inline-block px-2 py-1 bg-[var(--text-primary)] text-[var(--bg-base)] text-[10px] font-black uppercase tracking-wider rounded-md mb-2 shadow-sm">
                              {act.time}
                            </span>
                            <h4 className="text-sm font-extrabold mb-1">{act.activity}</h4>
                            <p className="text-xs text-[var(--text-secondary)] font-medium leading-relaxed">{act.description}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Right Column: The Widget Map */}
              <div className="h-[600px] w-full rounded-[32px] overflow-hidden border border-white/20 shadow-2xl relative bg-black/20 xl:sticky xl:top-[120px]">
                <TripMap start={startLocation} destination={destinationCoords} />

                
                {/* Map Floating Header */}
                <div className="absolute bottom-6 left-6 z-20 pointer-events-none flex justify-start items-end">
                  <div className="bg-black/60 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2 pointer-events-auto shadow-lg">
                    <span className="text-[10px] uppercase tracking-widest text-white/70 font-bold block mb-0.5">Exploring</span>
                    <span className="text-sm font-black text-white">{itinerary.destination}</span>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* ─── PRINT ONLY LAYOUT ─── */}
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
                <p className="font-extrabold text-2xl tracking-tighter">HumRahi</p>
              </div>
            </div>
          </div>

          {/* Daily Schedule */}
          <div>
            <h2 className="text-3xl font-extrabold uppercase tracking-tighter mb-8 border-b-[3px] border-black pb-3 text-black">Daily Itinerary</h2>
            <div className="space-y-10">
              {itinerary.days?.map((day) => (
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

      {/* Global Styles for Scrollbar in V2 */}
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(150, 150, 150, 0.3); border-radius: 4px; }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(150, 150, 150, 0.6); }
      `}</style>
    </div>
  );
}