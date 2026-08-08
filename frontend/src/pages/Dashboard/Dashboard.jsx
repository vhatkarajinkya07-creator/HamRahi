import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../services/api";
import TripMap from "../Itinerary/TripMap";

// ─── Cloudinary Photo Uploader Component ─────────────────────────────────────
function GalleryPhotoUploader({ onUpload }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const { data } = await api.post("/upload/photo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onUpload(data.url);
    } catch (err) {
      setUploadError(err.response?.data?.message || "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="px-6 py-2.5 bg-[var(--theme-primary)] text-white rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg hover:shadow-[var(--theme-primary)]/40 transition-all disabled:opacity-50"
      >
        {uploading ? (
          <><i className="pi pi-spin pi-spinner" /> Uploading…</>
        ) : (
          <><i className="pi pi-image" /> Add Photo</>
        )}
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      {uploadError && <p className="text-xs text-red-400">{uploadError}</p>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming");
  const [selectedActiveId, setSelectedActiveId] = useState(null);

  // Diary specific state
  const [selectedDay, setSelectedDay] = useState(1);
  const [editingDay, setEditingDay] = useState(null);
  const [diaryText, setDiaryText] = useState("");
  const [diaryPhoto, setDiaryPhoto] = useState("");
  const [diaryLoading, setDiaryLoading] = useState(false);

  // Completed trip diary viewer state
  const [selectedCompletedTrip, setSelectedCompletedTrip] = useState(null);
  const [completedSelectedDay, setCompletedSelectedDay] = useState(1);

  // Canvas refs for exports
  const coverCanvasRef = useRef(null);
  const routeCanvasRef = useRef(null);

  // ─── Data Loading ────────────────────────────────────────────────────────
  const loadTrips = async () => {
    setLoading(true);
    setError("");
    let fetched = [];
    try {
      const { data } = await api.get("/trips");
      fetched = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to load trips:", err);
      setError("Could not load trips.");
    } finally {
      // Merge with local storage if not synced
      try {
        const local = JSON.parse(localStorage.getItem("humrahi_client_itineraries") || "[]");
        if (Array.isArray(local) && local.length > 0) {
          const existingIds = new Set(fetched.map((t) => t._id || t.id));
          const missing = local.filter((l) => !existingIds.has(l._id || l.id));
          fetched = [...fetched, ...missing];
        }
      } catch (e) {
        console.warn("Could not load local itineraries", e);
      }
      setTrips(fetched);
      setLoading(false);
      if (fetched.some((t) => t.status === "active")) {
        setActiveTab("active");
      }
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  // Derived variables
  const activeTrips = trips.filter((t) => t.status === "active");
  const activeTrip = activeTrips.find((t) => (t._id || t.id) === selectedActiveId) || activeTrips[0];
  const upcomingTrips = trips.filter((t) => t.status === "upcoming");
  const completedTrips = trips.filter((t) => t.status === "completed");

  const getDaysCountdown = (dateString) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateString);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const handleUpdateStatus = async (tripId, newStatus) => {
    try {
      const { data } = await api.put(`/trips/${tripId}`, { status: newStatus });
      setTrips((prev) => prev.map((t) => (t._id === tripId ? data : t)));
      if (newStatus === "active") setActiveTab("active");
      if (newStatus === "completed") setActiveTab("completed");
    } catch (err) {
      setError(`Failed to update trip status.`);
    }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Delete this trip?")) return;
    try {
      // Try to delete from backend, ignore 404s if it doesn't exist there
      await api.delete(`/trips/${tripId}`).catch(err => {
        if (err.response?.status !== 404) throw err;
      });
      
      // Remove from UI state
      setTrips((prev) => prev.filter((t) => t._id !== tripId && t.id !== tripId));
      
      // Remove from localStorage
      try {
        const local = JSON.parse(localStorage.getItem("humrahi_client_itineraries") || "[]");
        const updatedLocal = local.filter((t) => t._id !== tripId && t.id !== tripId);
        localStorage.setItem("humrahi_client_itineraries", JSON.stringify(updatedLocal));
      } catch (e) {}
    } catch (err) {
      setError("Failed to delete trip.");
    }
  };

  // ─── Diary Helpers ───────────────────────────────────────────────────────
  // Convert standard diary date format (YYYY-MM-DD) into relative Day 1, Day 2, etc.
  const getDayNumberFromDate = (trip, entryDate) => {
    if (!trip.startDate) return -1;
    const start = new Date(trip.startDate);
    const current = new Date(entryDate);
    const diff = Math.ceil((current - start) / (1000 * 60 * 60 * 24));
    return diff + 1;
  };

  const getDiaryEntryForDay = (trip, dayNumber) => {
    if (!trip || !trip.diary) return null;
    const start = new Date(trip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const targetDate = start.toISOString().split("T")[0];
    return trip.diary.find(entry => entry.date === targetDate);
  };

  const handleSaveDiaryEntry = async (dayNumber) => {
    if (!activeTrip) return;
    setDiaryLoading(true);
    
    const start = new Date(activeTrip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const entryDate = start.toISOString().split("T")[0];

    const currentDiary = activeTrip.diary || [];
    const existingIndex = currentDiary.findIndex(e => e.date === entryDate);
    
    let updatedDiary = [...currentDiary];
    if (existingIndex >= 0) {
      updatedDiary[existingIndex] = { ...updatedDiary[existingIndex], text: diaryText, photo: diaryPhoto };
    } else {
      updatedDiary.push({ date: entryDate, text: diaryText, photo: diaryPhoto });
    }

    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data : t)));
      setEditingDay(null);
      setDiaryText("");
      setDiaryPhoto("");
    } catch (err) {
      setError("Failed to save diary entry.");
    } finally {
      setDiaryLoading(false);
    }
  };

  const startEditingDay = (dayNumber, existingEntry) => {
    setEditingDay(dayNumber);
    setDiaryText(existingEntry ? existingEntry.text : "");
    setDiaryPhoto(existingEntry ? (existingEntry.photo || "") : "");
  };

  const deleteDiaryEntry = async (dayNumber) => {
    if (!activeTrip) return;
    const start = new Date(activeTrip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const entryDate = start.toISOString().split("T")[0];
    
    const updatedDiary = (activeTrip.diary || []).filter(e => e.date !== entryDate);
    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data : t)));
    } catch (err) {
      setError("Failed to delete diary entry.");
    }
  };

  // ─── Photo Gallery Helpers ───────────────────────────────────────────────
  const handleAddGalleryPhoto = async (photoUrl) => {
    if (!activeTrip) return;
    try {
      const updatedPhotos = [...(activeTrip.photos || []), photoUrl];
      const { data } = await api.put(`/trips/${activeTrip._id}`, { photos: updatedPhotos });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data : t)));
    } catch (err) {
      setError("Failed to add photo to gallery.");
    }
  };

  const allPhotos = activeTrip?.photos || [];

  // ─── Render ──────────────────────────────────────────────────────────────
  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingTrips.length, icon: "pi-calendar" },
    { key: "active", label: "Active", count: activeTrips.length, icon: "pi-compass" },
    { key: "completed", label: "Past", count: completedTrips.length, icon: "pi-check-circle" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent text-[var(--text-primary)] flex items-center justify-center">
        <i className="pi pi-spin pi-compass text-6xl opacity-50" />
      </div>
    );
  }

  return (
    <section className="min-h-screen bg-transparent text-[var(--text-primary)] pt-28 pb-32 font-sans overflow-x-hidden">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8">
        
        {/* Header Section */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none mb-2">My Trips.</h1>
            <p className="text-[var(--text-secondary)] font-bold tracking-wide">Manage your itineraries and travel journals.</p>
          </div>
          <button onClick={() => navigate('/itinerary')} className="group relative px-6 py-3.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black tracking-wider uppercase hover:scale-105 transition-transform duration-300">
            <span className="flex items-center gap-2"><i className="pi pi-sparkles" /> Plan Custom Trip</span>
          </button>
        </motion.div>

        {error && (
          <div className="bg-red-500/10 text-red-400 px-6 py-4 rounded-xl font-bold mb-8 flex items-center gap-3">
            <i className="pi pi-exclamation-triangle" /> {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-12 overflow-x-auto pb-2 border-b border-[var(--border-subtle)]">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-6 py-4 font-bold text-sm tracking-wider uppercase transition-colors whitespace-nowrap flex items-center gap-2
                ${activeTab === tab.key ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              {activeTab === tab.key && (
                <motion.div layoutId="activeTabIndicator" className="absolute bottom-0 left-0 w-full h-1 bg-[var(--theme-primary)]" transition={{ type: "spring", duration: 0.5 }} />
              )}
              <i className={`pi ${tab.icon}`} /> {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
            
            {/* ── UPCOMING ──────────────────────────────────────────────── */}
            {activeTab === "upcoming" && (
              <div className="grid gap-6 md:grid-cols-2">
                {upcomingTrips.length === 0 ? (
                  <div className="md:col-span-2 py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl shadow-sm">
                    <i className="pi pi-calendar-plus text-5xl opacity-30 mb-4 block" />
                    <h3 className="text-xl font-bold mb-2">No upcoming trips</h3>
                    <p className="text-[var(--text-secondary)] text-sm mb-6 max-w-sm mx-auto">Generate a personalized itinerary and save it to your dashboard.</p>
                    <button onClick={() => navigate('/itinerary')} className="px-6 py-2 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-lg font-bold text-sm hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white transition-all">Create Itinerary</button>
                  </div>
                ) : (
                  upcomingTrips.map((trip) => (
                    <div key={trip._id} className="p-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl flex flex-col gap-6 hover:shadow-lg transition-shadow">
                      <img src={trip.heroImage} alt={trip.destination} className="w-full h-48 object-cover rounded-2xl border border-[var(--border-subtle)]" />
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h2 className="text-2xl font-black">{trip.name}</h2>
                          <span className="bg-[var(--bg-surface-raised)] px-3 py-1 rounded-full text-xs font-bold">{getDaysCountdown(trip.startDate)} days left</span>
                        </div>
                        <p className="text-[var(--text-secondary)] text-sm mb-4"><i className="pi pi-map-marker" /> {trip.destination}</p>
                        <p className="text-[var(--text-secondary)] text-sm line-clamp-2">{trip.itinerarySummary}</p>
                      </div>
                      <div className="mt-auto pt-4 border-t border-[var(--border-subtle)] flex gap-2 justify-between items-center">
                        <span className="text-xs font-bold text-[var(--text-secondary)]">{trip.startDate} — {trip.endDate}</span>
                        <div className="flex gap-2">
                          <button onClick={() => handleDeleteTrip(trip._id)} className="h-9 w-9 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors"><i className="pi pi-trash text-sm" /></button>
                          <button onClick={() => handleUpdateStatus(trip._id, "active")} className="h-9 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] text-xs font-bold uppercase hover:opacity-80 transition-opacity">Start Trip</button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ── ACTIVE SCROLLABLE JOURNAL ─────────────────────────────── */}
            {activeTab === "active" && (
              <div className="space-y-12">
                {activeTrips.length === 0 ? (
                  <div className="py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl shadow-sm">
                    <i className="pi pi-compass text-5xl opacity-30 mb-4 block" />
                    <h3 className="text-xl font-bold mb-2">No active journeys</h3>
                    <p className="text-[var(--text-secondary)] text-sm">Start an upcoming trip to unlock the live travel journal.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-16">
                    
                    {/* Active Trips Tabs (if multiple) */}
                    {activeTrips.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-2">
                        {activeTrips.map(trip => (
                          <button key={trip._id} onClick={() => setSelectedActiveId(trip._id)} className={`px-4 py-2 rounded-xl border text-sm font-bold ${activeTrip._id === trip._id ? 'bg-[var(--bg-surface-raised)] border-[var(--theme-primary)]' : 'border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'}`}>{trip.name}</button>
                        ))}
                      </div>
                    )}

                    {/* 1. TRIP HERO */}
                    <div className="relative w-full h-[400px] md:h-[500px] rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-xl group">
                      <img src={activeTrip.heroImage} className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="Hero" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                      <div className="absolute top-6 right-6 flex gap-2">
                        <button onClick={() => handleDeleteTrip(activeTrip._id)} className="px-4 py-2 bg-red-500/20 backdrop-blur-md border border-red-500/50 rounded-lg text-red-100 font-bold text-xs hover:bg-red-500 hover:text-white transition-colors">
                          <i className="pi pi-trash" />
                        </button>
                        <button onClick={() => handleUpdateStatus(activeTrip._id, "completed")} className="px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white font-bold text-xs hover:bg-white/30 transition-colors">Mark Completed</button>
                      </div>
                      <div className="absolute bottom-8 left-8 right-8">
                        <span className="inline-block px-3 py-1 rounded-full bg-green-500/20 border border-green-500/50 text-green-400 text-[10px] font-black uppercase tracking-widest mb-3">
                          <span className="animate-ping inline-flex h-2 w-2 rounded-full bg-green-400 mr-2" /> Live Journey
                        </span>
                        <h2 className="text-5xl md:text-7xl font-black text-white leading-none mb-2">{activeTrip.name}</h2>
                        <div className="flex gap-4 text-white/70 font-bold text-sm">
                          <span><i className="pi pi-map-marker" /> {activeTrip.destination}</span>
                          <span><i className="pi pi-calendar" /> {activeTrip.startDate} — {activeTrip.endDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* DAY SELECTOR */}
                    <div className="flex gap-3 overflow-x-auto pb-4 hide-scrollbar">
                      {Array.from({ length: activeTrip.daysCount }).map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedDay(idx + 1)}
                          className={`px-6 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${selectedDay === idx + 1 ? 'bg-[var(--text-primary)] text-[var(--bg-base)] shadow-[0_4px_15px_rgba(0,0,0,0.3)] scale-105' : 'bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white'}`}
                        >
                          Day {idx + 1}
                        </button>
                      ))}
                    </div>

                    {/* Main Grid: Left (Itinerary Timeline) & Right (Day-wise Diary) */}
                    <div className="grid lg:grid-cols-[1fr_1.5fr] gap-12 items-start">
                      
                      {/* 2. ITINERARY TIMELINE & MAP */}
                      <div className="sticky top-28 space-y-6">
                        {activeTrip.destinationCoordinates && (
                          <div className="h-[400px] w-full rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-lg relative z-0">
                            <TripMap 
                              start={activeTrip.startLocation} 
                              destination={{ ...activeTrip.destinationCoordinates, name: activeTrip.destination }} 
                            />
                          </div>
                        )}
                        <div className="bg-[var(--bg-surface)]/40 p-6 rounded-[32px] border border-[var(--border-subtle)] backdrop-blur-md">
                          <h3 className="text-3xl font-black mb-2">Itinerary</h3>
                          <p className="text-[var(--text-secondary)] text-sm mb-8">Your day-by-day plan.</p>
                        
                        <div className="space-y-6">
                          {(!activeTrip.days || activeTrip.days.length === 0) ? (
                            <p className="text-sm opacity-50">No itinerary generated for this trip.</p>
                          ) : (
                            activeTrip.days.filter(d => d.day === selectedDay).map((dayObj, index) => (
                              <div key={index} className="relative pl-6 border-l-2 border-[var(--border-subtle)]">
                                <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-primary)]" />
                                <h4 className="text-xl font-black mb-1">{dayObj.day === 0 ? "Travel Day" : `Day ${dayObj.day}`}</h4>
                                <h5 className="text-sm font-bold text-[var(--theme-primary)] mb-4">{dayObj.title}</h5>
                                <div className="space-y-4">
                                  {dayObj.activities.map((act, i) => (
                                    <div key={i} className="bg-[var(--bg-base)] p-3 rounded-xl border border-[var(--border-subtle)]">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">{act.time}</span>
                                      <p className="font-bold text-sm mt-1">{act.activity}</p>
                                      {act.description && <p className="text-[10px] text-[var(--text-secondary)] mt-1 opacity-80">{act.description}</p>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                      {/* 3. TRAVEL DIARY (DAY-WISE) */}
                      <div>
                        <h3 className="text-4xl font-black mb-2">Travel Diary</h3>
                        <p className="text-[var(--text-secondary)] text-sm mb-8">Log your memories directly against your itinerary days.</p>
                        
                        <div className="space-y-8">
                          {Array.from({ length: activeTrip.daysCount })
                            .filter((_, idx) => (idx + 1) === selectedDay)
                            .map((_, idx) => {
                            const dayNumber = selectedDay;
                            const existingEntry = getDiaryEntryForDay(activeTrip, dayNumber);
                            const isEditing = editingDay === dayNumber;

                            return (
                              <div key={dayNumber} className="bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 md:p-8 rounded-[32px] border border-[var(--border-subtle)] shadow-sm">
                                <div className="flex justify-between items-center mb-6">
                                  <div>
                                    <h4 className="text-2xl font-black">Day {dayNumber}</h4>
                                    <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                                      {new Date(new Date(activeTrip.startDate).getTime() + (dayNumber - 1) * 24 * 60 * 60 * 1000).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                                    </span>
                                  </div>
                                  {!isEditing && (
                                    <button onClick={() => startEditingDay(dayNumber, existingEntry)} className="h-10 w-10 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-center hover:bg-[var(--theme-primary)] hover:text-white transition-colors">
                                      <i className={`pi ${existingEntry ? 'pi-pencil' : 'pi-plus'}`} />
                                    </button>
                                  )}
                                </div>

                                <AnimatePresence mode="wait">
                                  {isEditing ? (
                                    <motion.form 
                                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                                      onSubmit={(e) => { e.preventDefault(); handleSaveDiaryEntry(dayNumber); }}
                                    >
                                      <div className="flex flex-col gap-5 w-full">
                                        <textarea
                                          value={diaryText}
                                          onChange={(e) => setDiaryText(e.target.value)}
                                          placeholder="What happened today?..."
                                          className="w-full h-full min-h-[160px] bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-2xl p-4 font-medium focus:border-[var(--theme-primary)] focus:outline-none resize-none"
                                          required
                                        />
                                        
                                        <div className="bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-5 w-full">
                                          <div className="flex justify-between items-center mb-4">
                                            <div>
                                              <h5 className="font-bold text-sm">Add a Memory Photo</h5>
                                              <p className="text-[10px] text-[var(--text-secondary)]">Attach a picture to this specific day.</p>
                                            </div>
                                            <GalleryPhotoUploader onUpload={(url) => setDiaryPhoto(url)} />
                                          </div>
                                          
                                          {diaryPhoto && (
                                            <div className="relative rounded-xl overflow-hidden border border-[var(--border-subtle)] inline-block mt-2 group">
                                              <img src={diaryPhoto} alt="Uploaded preview" className="h-32 w-auto object-cover" />
                                              <button
                                                type="button"
                                                onClick={() => setDiaryPhoto("")}
                                                className="absolute top-2 right-2 h-7 w-7 bg-red-500/80 backdrop-blur-md rounded-full text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                                              >
                                                <i className="pi pi-times text-xs" />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex justify-end gap-3 mt-4">
                                        {existingEntry && (
                                          <button type="button" onClick={() => deleteDiaryEntry(dayNumber)} className="px-5 py-2.5 bg-red-500/10 text-red-500 rounded-xl font-bold text-sm hover:bg-red-500 hover:text-white transition-colors">Delete</button>
                                        )}
                                        <button type="button" onClick={() => setEditingDay(null)} className="px-5 py-2.5 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-xl font-bold text-sm">Cancel</button>
                                        <button type="submit" disabled={diaryLoading} className="px-6 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold text-sm flex items-center gap-2">
                                          {diaryLoading ? <i className="pi pi-spin pi-spinner" /> : <i className="pi pi-check" />} Save Memory
                                        </button>
                                      </div>
                                    </motion.form>
                                  ) : existingEntry ? (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                                      {existingEntry.photo && (
                                        <img src={existingEntry.photo} alt={`Day ${dayNumber}`} className="w-full max-h-[400px] object-cover rounded-2xl border border-[var(--border-subtle)]" />
                                      )}
                                      <p className="text-[var(--text-primary)]/90 font-medium whitespace-pre-wrap leading-relaxed">{existingEntry.text}</p>
                                    </motion.div>
                                  ) : (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-6 flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-subtle)] rounded-2xl opacity-50">
                                      <i className="pi pi-book text-3xl mb-2" />
                                      <p className="text-sm font-bold">No memories written yet.</p>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 4. PHOTO GALLERY */}
                    <div className="mt-8 pt-12 border-t border-[var(--border-subtle)]">
                      <div className="flex justify-between items-end mb-8">
                        <div>
                          <h3 className="text-4xl font-black mb-2">Photo Gallery</h3>
                          <p className="text-[var(--text-secondary)] text-sm">All memories captured during this trip.</p>
                        </div>
                        <GalleryPhotoUploader onUpload={handleAddGalleryPhoto} />
                      </div>
                      
                      {allPhotos.length === 0 ? (
                        <div className="py-20 text-center rounded-3xl border border-dashed border-[var(--border-subtle)]">
                          <i className="pi pi-images text-4xl opacity-30 mb-2 block" />
                          <p className="text-[var(--text-secondary)] text-sm font-bold">No photos added. Upload photos in your daily diary.</p>
                        </div>
                      ) : (
                        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                          {allPhotos.map((photoUrl, i) => (
                            <div key={i} className="relative group rounded-2xl overflow-hidden border border-[var(--border-subtle)] break-inside-avoid">
                              <img src={photoUrl} alt={`Memory ${i}`} className="w-full h-auto transition-transform duration-500 group-hover:scale-105" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── COMPLETED ─────────────────────────────────────────────── */}
            {activeTab === "completed" && (
              <div>
                {selectedCompletedTrip ? (
                  /* ═══ COMPLETED TRIP DIARY VIEWER (READ-ONLY) ═══ */
                  <div className="flex flex-col gap-16">

                    {/* Back Button */}
                    <button
                      onClick={() => { setSelectedCompletedTrip(null); setCompletedSelectedDay(1); }}
                      className="self-start flex items-center gap-2 text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group"
                    >
                      <i className="pi pi-arrow-left transition-transform group-hover:-translate-x-1" />
                      Back to Completed Trips
                    </button>

                    {/* Hero Banner */}
                    <div className="relative w-full h-[400px] md:h-[500px] rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-xl">
                      <img src={selectedCompletedTrip.heroImage} className="absolute inset-0 w-full h-full object-cover" alt="Trip" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                      <div className="absolute top-6 right-6">
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
                          <i className="pi pi-check-circle" /> Trip Completed
                        </span>
                      </div>
                      <div className="absolute bottom-8 left-8 right-8">
                        <h2 className="text-5xl md:text-7xl font-black text-white leading-none mb-3">{selectedCompletedTrip.name}</h2>
                        <div className="flex flex-wrap gap-4 text-white/70 font-bold text-sm">
                          <span><i className="pi pi-map-marker" /> {selectedCompletedTrip.destination}</span>
                          <span><i className="pi pi-calendar" /> {selectedCompletedTrip.startDate} — {selectedCompletedTrip.endDate}</span>
                          <span><i className="pi pi-clock" /> {selectedCompletedTrip.daysCount} Days</span>
                          {selectedCompletedTrip.diary?.length > 0 && <span>📖 {selectedCompletedTrip.diary.length} {selectedCompletedTrip.diary.length === 1 ? 'Entry' : 'Entries'}</span>}
                          {selectedCompletedTrip.photos?.length > 0 && <span>📷 {selectedCompletedTrip.photos.length} Photos</span>}
                        </div>
                      </div>
                    </div>

                    {/* Day Selector */}
                    <div className="flex gap-3 overflow-x-auto pb-4 hide-scrollbar">
                      {Array.from({ length: selectedCompletedTrip.daysCount }).map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setCompletedSelectedDay(idx + 1)}
                          className={`px-6 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${completedSelectedDay === idx + 1 ? 'bg-[var(--text-primary)] text-[var(--bg-base)] shadow-[0_4px_15px_rgba(0,0,0,0.3)] scale-105' : 'bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white'}`}
                        >
                          Day {idx + 1}
                        </button>
                      ))}
                    </div>

                    {/* Main Grid: Left (Itinerary/Map) & Right (Diary) */}
                    <div className="grid lg:grid-cols-[1fr_1.5fr] gap-12 items-start">

                      {/* Itinerary Timeline + Map (Read-Only) */}
                      <div className="sticky top-28 space-y-6">
                        {selectedCompletedTrip.destinationCoordinates && (
                          <div className="h-[400px] w-full rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-lg relative z-0">
                            <TripMap
                              start={selectedCompletedTrip.startLocation}
                              destination={{ ...selectedCompletedTrip.destinationCoordinates, name: selectedCompletedTrip.destination }}
                            />
                          </div>
                        )}
                        <div className="bg-[var(--bg-surface)]/40 p-6 rounded-[32px] border border-[var(--border-subtle)] backdrop-blur-md">
                          <h3 className="text-3xl font-black mb-2">Itinerary</h3>
                          <p className="text-[var(--text-secondary)] text-sm mb-8">Your day-by-day plan.</p>
                          <div className="space-y-6">
                            {(!selectedCompletedTrip.days || selectedCompletedTrip.days.length === 0) ? (
                              <p className="text-sm opacity-50">No itinerary was generated for this trip.</p>
                            ) : (
                              selectedCompletedTrip.days.filter(d => d.day === completedSelectedDay).map((dayObj, index) => (
                                <div key={index} className="relative pl-6 border-l-2 border-[var(--border-subtle)]">
                                  <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-primary)]" />
                                  <h4 className="text-xl font-black mb-1">{dayObj.day === 0 ? "Travel Day" : `Day ${dayObj.day}`}</h4>
                                  <h5 className="text-sm font-bold text-[var(--theme-primary)] mb-4">{dayObj.title}</h5>
                                  <div className="space-y-4">
                                    {dayObj.activities.map((act, i) => (
                                      <div key={i} className="bg-[var(--bg-base)] p-3 rounded-xl border border-[var(--border-subtle)]">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">{act.time}</span>
                                        <p className="font-bold text-sm mt-1">{act.activity}</p>
                                        {act.description && <p className="text-[10px] text-[var(--text-secondary)] mt-1 opacity-80">{act.description}</p>}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Travel Diary (Read-Only) */}
                      <div>
                        <h3 className="text-4xl font-black mb-2">Travel Diary</h3>
                        <p className="text-[var(--text-secondary)] text-sm mb-8">Your memories from this journey.</p>

                        <div className="space-y-8">
                          {Array.from({ length: selectedCompletedTrip.daysCount })
                            .filter((_, idx) => (idx + 1) === completedSelectedDay)
                            .map(() => {
                              const dayNumber = completedSelectedDay;
                              const existingEntry = getDiaryEntryForDay(selectedCompletedTrip, dayNumber);

                              return (
                                <div key={dayNumber} className="bg-[var(--bg-surface)] p-6 md:p-8 rounded-[32px] border border-[var(--border-subtle)] shadow-sm">
                                  <div className="flex justify-between items-center mb-6">
                                    <div>
                                      <h4 className="text-2xl font-black">Day {dayNumber}</h4>
                                      <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                                        {new Date(new Date(selectedCompletedTrip.startDate).getTime() + (dayNumber - 1) * 24 * 60 * 60 * 1000).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                                      </span>
                                    </div>
                                    {existingEntry && (
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                                        <i className="pi pi-check" /> Memory Saved
                                      </span>
                                    )}
                                  </div>

                                  {existingEntry ? (
                                    <div className="flex flex-col gap-4">
                                      {existingEntry.photo && (
                                        <img src={existingEntry.photo} alt={`Day ${dayNumber}`} className="w-full max-h-[400px] object-cover rounded-2xl border border-[var(--border-subtle)]" />
                                      )}
                                      <p className="text-[var(--text-primary)]/90 font-medium whitespace-pre-wrap leading-relaxed">{existingEntry.text}</p>
                                    </div>
                                  ) : (
                                    <div className="py-6 flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-subtle)] rounded-2xl opacity-50">
                                      <i className="pi pi-book text-3xl mb-2" />
                                      <p className="text-sm font-bold">No memories written for this day.</p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </div>

                    {/* Photo Gallery (Read-Only) */}
                    <div className="mt-8 pt-12 border-t border-[var(--border-subtle)]">
                      <div className="mb-8">
                        <h3 className="text-4xl font-black mb-2">📷 Trip Memories</h3>
                        <p className="text-[var(--text-secondary)] text-sm">All photos captured during this journey.</p>
                      </div>

                      {(selectedCompletedTrip.photos?.length || 0) === 0 ? (
                        <div className="py-20 text-center rounded-3xl border border-dashed border-[var(--border-subtle)]">
                          <i className="pi pi-images text-4xl opacity-30 mb-2 block" />
                          <p className="text-[var(--text-secondary)] text-sm font-bold">No photos were captured during this trip.</p>
                        </div>
                      ) : (
                        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                          {selectedCompletedTrip.photos.map((photoUrl, i) => (
                            <div key={i} className="relative group rounded-2xl overflow-hidden border border-[var(--border-subtle)] break-inside-avoid">
                              <img src={photoUrl} alt={`Memory ${i + 1}`} className="w-full h-auto transition-transform duration-500 group-hover:scale-105" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* ═══ COMPLETED TRIPS GRID ═══ */
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {completedTrips.length === 0 ? (
                      <div className="md:col-span-2 lg:col-span-3 py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        <i className="pi pi-check-circle text-5xl opacity-30 mb-4 block" />
                        <h3 className="text-xl font-bold mb-2">No completed trips</h3>
                        <p className="text-[var(--text-secondary)] text-sm">Mark an active trip as completed to view it here.</p>
                      </div>
                    ) : (
                      completedTrips.map((trip) => {
                        const diaryCount = trip.diary?.length || 0;
                        const photoCount = trip.photos?.length || 0;
                        const hasDiary = diaryCount > 0 || photoCount > 0;

                        return (
                          <div key={trip._id} className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden group hover:shadow-xl transition-shadow duration-500">
                            <div className="h-48 relative">
                              <img src={trip.heroImage} className="w-full h-full object-cover grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700" alt="Past Trip" />
                              <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 bg-emerald-600/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-emerald-400/30 text-white text-[10px] font-black uppercase tracking-widest">
                                <i className="pi pi-check-circle text-[10px]" /> Completed
                              </div>
                            </div>
                            <div className="p-6 flex flex-col gap-4">
                              <div>
                                <h3 className="text-2xl font-black mb-1">{trip.name}</h3>
                                <p className="text-[var(--text-secondary)] font-bold text-sm"><i className="pi pi-calendar" /> {trip.startDate} — {trip.endDate}</p>
                              </div>

                              {/* Diary & Photo Counts */}
                              <div className="flex gap-4 text-xs font-bold text-[var(--text-secondary)]">
                                {diaryCount > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    📖 {diaryCount} {diaryCount === 1 ? 'Entry' : 'Entries'}
                                  </span>
                                )}
                                {photoCount > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    📷 {photoCount} Photos
                                  </span>
                                )}
                                {!hasDiary && (
                                  <span className="opacity-50">No diary entries</span>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex flex-col gap-2 mt-auto">
                                {hasDiary && (
                                  <button
                                    onClick={() => { setSelectedCompletedTrip(trip); setCompletedSelectedDay(1); }}
                                    className="w-full py-2.5 bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/20 text-[var(--theme-primary)] rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-[var(--theme-primary)] hover:text-white transition-colors"
                                  >
                                    <i className="pi pi-book" /> View Travel Diary
                                  </button>
                                )}
                                <button onClick={() => handleDeleteTrip(trip._id)} className="w-full py-2.5 bg-red-500/10 text-red-500 rounded-xl font-bold text-xs hover:bg-red-500 hover:text-white transition-colors">Delete Trip</button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
