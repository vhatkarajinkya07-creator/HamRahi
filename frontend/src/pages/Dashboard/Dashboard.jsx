// Dashboard.jsx — fully API-driven, premium dark glassmorphism UI
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "primereact/button";
import { Message } from "primereact/message";
import api from "../../services/api";

// ─── Cloudinary photo uploader sub-component ─────────────────────────────────
function DiaryPhotoUploader({ value, onChange }) {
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
      onChange(data.url);
    } catch (err) {
      setUploadError(err.response?.data?.message || "Upload failed. Try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2 mt-2">
      <span className="text-[10px] font-black uppercase tracking-widest text-white/50">Photo (optional)</span>

      {value ? (
        <div className="relative w-full rounded-2xl overflow-hidden border border-white/10 group">
          <img src={value} alt="Diary" className="h-40 w-full object-cover transition-transform group-hover:scale-105 duration-500" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-red-500 transition-colors"
            title="Remove photo"
          >
            <i className="pi pi-times text-xs" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex flex-col items-center justify-center gap-2 w-full h-32 rounded-2xl border border-dashed border-white/20 bg-white/5 text-xs font-bold text-white/50 hover:bg-white/10 hover:border-white/40 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
        >
          {uploading ? (
            <><i className="pi pi-spin pi-spinner text-lg" /> Uploading…</>
          ) : (
            <><i className="pi pi-camera text-2xl" /> Add a Memory</>
          )}
        </button>
      )}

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

  // Diary form state
  const [diaryText, setDiaryText] = useState("");
  const [diaryDate, setDiaryDate] = useState("");
  const [diaryPhoto, setDiaryPhoto] = useState("");
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [diaryLoading, setDiaryLoading] = useState(false);
  const [isDiaryOpen, setIsDiaryOpen] = useState(false);

  // Canvas refs for card export
  const coverCanvasRef = useRef(null);
  const routeCanvasRef = useRef(null);

  // ─── Load Trips ───────────────────────────────────────────────────────────
  const loadTrips = async () => {
    setLoading(true);
    setError("");
    let fetched = [];
    try {
      const { data } = await api.get("/trips");
      fetched = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to load trips:", err);
      setError("Could not load trips. Please check your connection.");
    } finally {
      try {
        const local = JSON.parse(localStorage.getItem("hamrahi_client_itineraries") || "[]");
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

  // Derived lists
  const activeTrips = trips.filter((t) => t.status === "active");
  const activeTrip = activeTrips.find((t) => (t._id || t.id) === selectedActiveId) || activeTrips[0];
  const upcomingTrips = trips.filter((t) => t.status === "upcoming");
  const completedTrips = trips.filter((t) => t.status === "completed");

  const getDaysCountdown = (dateString) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateString);
    const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const handleUpdateStatus = async (tripId, newStatus) => {
    setError("");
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
    if (!window.confirm("Delete this trip permanently?")) return;
    setError("");
    try {
      await api.delete(`/trips/${tripId}`);
      setTrips((prev) => prev.filter((t) => t._id !== tripId));
    } catch (err) {
      setError("Failed to delete trip.");
    }
  };

  // ─── Diary CRUD ───────────────────────────────────────────────────────────
  const handleAddDiaryEntry = async (e) => {
    e.preventDefault();
    if (!activeTrip || !diaryText.trim()) return;
    setDiaryLoading(true);
    setError("");

    const currentDiary = activeTrip.diary || [];
    let updatedDiary;

    if (editingEntryId) {
      updatedDiary = currentDiary.map((entry) =>
        (entry._id === editingEntryId || entry.id === editingEntryId)
          ? { ...entry, text: diaryText, date: diaryDate, photo: diaryPhoto || entry.photo }
          : entry
      );
      setEditingEntryId(null);
    } else {
      const newEntry = {
        date: diaryDate || new Date().toISOString().split("T")[0],
        text: diaryText,
        photo: diaryPhoto
      };
      updatedDiary = [...currentDiary, newEntry];
    }

    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data : t)));
      setDiaryText("");
      setDiaryDate("");
      setDiaryPhoto("");
      setIsDiaryOpen(false);
    } catch (err) {
      setError("Failed to save diary entry.");
    } finally {
      setDiaryLoading(false);
    }
  };

  const handleEditDiaryEntry = (entry) => {
    setEditingEntryId(entry._id || entry.id);
    setDiaryText(entry.text);
    setDiaryDate(entry.date);
    setDiaryPhoto(entry.photo || "");
    setIsDiaryOpen(true);
  };

  const handleDeleteDiaryEntry = async (entryId) => {
    if (!activeTrip) return;
    const updatedDiary = (activeTrip.diary || []).filter(
      (entry) => entry._id !== entryId && entry.id !== entryId
    );
    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => (t._id === activeTrip._id ? data : t)));
    } catch (err) {
      setError("Failed to delete diary entry.");
    }
  };

  const cancelEdit = () => {
    setEditingEntryId(null);
    setDiaryText("");
    setDiaryDate("");
    setDiaryPhoto("");
    setIsDiaryOpen(false);
  };

  // ─── Canvas Card Export ───────────────────────────────────────────────────
  const generateCoverCard = (trip) => {
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#000000");
    grad.addColorStop(1, "#1a1a2e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Abstract shapes
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.beginPath(); ctx.arc(400, -50, 200, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-50, 500, 300, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#A78BFA";
    ctx.font = "bold 16px Inter, sans-serif";
    ctx.fillText("HAMRAHI PASSPORT", 40, 80);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 48px Inter, sans-serif";
    const dest = (trip.destination || trip.name).toUpperCase();
    if(dest.length > 15) {
      ctx.font = "900 36px Inter, sans-serif";
    }
    ctx.fillText(dest, 40, 150);

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "bold 20px Inter, sans-serif";
    ctx.fillText(`${trip.country || "GLOBAL ADVENTURE"}`, 40, 190);

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "500 16px Inter, sans-serif";
    ctx.fillText(`DURATION: ${trip.daysCount} DAYS`, 40, 280);
    ctx.fillText(`STYLE: ${trip.travelStyle?.toUpperCase()}`, 40, 310);
    ctx.fillText(`BUDGET: ${trip.budget?.toUpperCase()}`, 40, 340);
    ctx.fillText(`DATES: ${trip.startDate} — ${trip.endDate}`, 40, 370);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 25, canvas.width - 50, canvas.height - 50);

    const link = document.createElement("a");
    link.download = `${(trip.destination || trip.name).toLowerCase().replace(/\s+/g, "_")}_passport.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const generateRouteCard = (trip) => {
    const canvas = routeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#000000");
    grad.addColorStop(1, "#0d1b2a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#38BDF8";
    ctx.font = "bold 16px Inter, sans-serif";
    ctx.fillText("HAMRAHI ROUTE MAP", 40, 80);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 36px Inter, sans-serif";
    ctx.fillText((trip.destination || trip.name).toUpperCase(), 40, 140);

    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 3;
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(80, 350);
    ctx.quadraticCurveTo(200, 200, 320, 300);
    ctx.lineTo(420, 220);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#FFFFFF";
    [[80, 350], [320, 300], [420, 220]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "500 14px Inter, sans-serif";
    ctx.fillText(`JOURNEY: ${trip.startDate} → ${trip.endDate}`, 40, 480);
    ctx.fillText(`${trip.daysCount} DAYS • ${trip.travelStyle?.toUpperCase()}`, 40, 510);

    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.strokeRect(25, 25, canvas.width - 50, canvas.height - 50);

    const link = document.createElement("a");
    link.download = `${(trip.destination || trip.name).toLowerCase().replace(/\s+/g, "_")}_route.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingTrips.length, icon: "pi-calendar" },
    { key: "active", label: "Active", count: activeTrips.length, icon: "pi-compass" },
    { key: "completed", label: "Past", count: completedTrips.length, icon: "pi-check-circle" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <i className="pi pi-spin pi-compass text-6xl text-[var(--text-primary)]/50" />
          <h2 className="text-xl font-black tracking-widest uppercase text-[var(--text-primary)]/70">Accessing Dashboard</h2>
        </div>
      </div>
    );
  }

  return (
    <section className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] pt-28 pb-32 px-4 md:px-8 font-sans overflow-x-hidden">
      <div className="max-w-[1400px] mx-auto">

        {/* Hidden canvases for card export */}
        <canvas ref={coverCanvasRef} width={500} height={600} className="hidden" />
        <canvas ref={routeCanvasRef} width={500} height={600} className="hidden" />

        {/* Top Header & Custom Trip Button */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8 mb-12 border-b border-[var(--border-subtle)] pb-8"
        >
          <div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none mb-4">My Trips.</h1>
            <p className="text-[var(--text-secondary)] font-bold tracking-wide">Manage your journeys, memories, and itineraries.</p>
          </div>
          <button 
            onClick={() => navigate('/itinerary')}
            className="group relative px-8 py-4 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-2xl font-black tracking-wider uppercase overflow-hidden hover:scale-105 transition-transform duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-violet-400 to-blue-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <span className="relative z-10 flex items-center gap-2 group-hover:text-white transition-colors duration-300">
              <i className="pi pi-sparkles" /> Plan Custom Trip
            </span>
          </button>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-500/10 border border-red-500/20 text-red-400 px-6 py-4 rounded-2xl font-bold mb-8 flex items-center gap-3">
            <i className="pi pi-exclamation-triangle" /> {error}
          </motion.div>
        )}

        {/* Animated Tabs */}
        <div className="flex gap-2 mb-12 overflow-x-auto custom-scrollbar pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-6 py-3 rounded-2xl font-bold text-sm tracking-wider uppercase transition-colors whitespace-nowrap flex items-center gap-2
                ${activeTab === tab.key ? 'text-[var(--bg-base)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/50'}`}
            >
              {activeTab === tab.key && (
                <motion.div layoutId="activeTab" className="absolute inset-0 bg-[var(--text-primary)] rounded-2xl" transition={{ type: "spring", duration: 0.6 }} />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <i className={`pi ${tab.icon}`} /> {tab.label} <span className="opacity-50">({tab.count})</span>
              </span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            {/* ── UPCOMING ──────────────────────────────────────────────────── */}
            {activeTab === "upcoming" && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {upcomingTrips.length === 0 ? (
                  <div className="xl:col-span-2 py-32 text-center rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-md shadow-sm">
                    <i className="pi pi-calendar-plus text-6xl text-[var(--text-secondary)]/50 mb-6 block" />
                    <h3 className="text-2xl font-black mb-2">No upcoming adventures</h3>
                    <p className="text-[var(--text-secondary)] mb-8 max-w-sm mx-auto font-medium">Use our AI to craft a personalized itinerary and save it to your dashboard.</p>
                    <button onClick={() => navigate('/itinerary')} className="px-6 py-3 bg-[var(--bg-surface-raised)] hover:bg-[var(--theme-primary)] hover:text-white rounded-xl font-bold transition-colors border border-[var(--border-subtle)]">
                      Create a Trip
                    </button>
                  </div>
                ) : (
                  upcomingTrips.map((trip) => {
                    const countdown = getDaysCountdown(trip.startDate);
                    return (
                      <div key={trip._id} className="flex flex-col md:flex-row gap-6 p-6 md:p-8 rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl hover:shadow-xl transition-all group">
                        <div className="w-full md:w-[240px] h-[200px] md:h-full shrink-0 overflow-hidden rounded-2xl relative shadow-md">
                          <img src={trip.heroImage || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80"} alt="Hero" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                          <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 shadow-sm">
                            <span className="text-white font-black text-sm">{countdown} DAYS LEFT</span>
                          </div>
                        </div>
                        <div className="flex flex-col flex-1 justify-between">
                          <div>
                            <h2 className="text-3xl font-black tracking-tight leading-none mb-2">{trip.name}</h2>
                            <p className="text-[var(--text-secondary)] font-bold text-sm mb-4"><i className="pi pi-map-marker text-[var(--theme-primary)]" /> {trip.destination}{trip.country ? `, ${trip.country}` : ""}</p>
                            <p className="text-[var(--text-secondary)] text-sm leading-relaxed line-clamp-3">{trip.itinerarySummary}</p>
                          </div>
                          
                          <div className="mt-6 pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
                            <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)]">
                              <span><i className="pi pi-calendar mr-1" /> {trip.startDate}</span>
                              <span><i className="pi pi-wallet mr-1" /> {trip.budget}</span>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleDeleteTrip(trip._id)} className="h-10 w-10 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors" title="Delete">
                                <i className="pi pi-trash" />
                              </button>
                              <button onClick={() => handleUpdateStatus(trip._id, "active")} className="h-10 px-6 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black text-xs uppercase tracking-wider hover:opacity-80 transition-opacity">
                                Start Trip
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ── ACTIVE ────────────────────────────────────────────────────── */}
            {activeTab === "active" && (
              <div className="space-y-8">
                {activeTrips.length === 0 ? (
                  <div className="py-32 text-center rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-md">
                    <i className="pi pi-compass text-6xl text-[var(--text-secondary)]/50 mb-6 block" />
                    <h3 className="text-2xl font-black mb-2">No active journeys</h3>
                    <p className="text-[var(--text-secondary)] font-medium">Start an upcoming trip to unlock the live travel diary feature.</p>
                  </div>
                ) : (
                  <div className="flex flex-col lg:flex-row gap-8">
                    {/* Active Trip Selector (if multiple) */}
                    {activeTrips.length > 1 && (
                      <div className="lg:w-[280px] shrink-0 flex flex-col gap-4">
                        <h4 className="font-black text-sm uppercase tracking-widest text-[var(--text-secondary)] mb-2">Ongoing Trips</h4>
                        {activeTrips.map(trip => (
                          <button
                            key={trip._id}
                            onClick={() => setSelectedActiveId(trip._id || trip.id)}
                            className={`p-4 rounded-2xl border text-left transition-all ${
                              (activeTrip._id || activeTrip.id) === (trip._id || trip.id)
                                ? 'bg-[var(--bg-surface-raised)] border-[var(--border-subtle)] shadow-sm'
                                : 'bg-transparent border-transparent hover:bg-[var(--bg-surface)]'
                            }`}
                          >
                            <h5 className="font-bold text-lg leading-tight mb-1">{trip.name}</h5>
                            <span className="text-xs font-bold text-[var(--text-secondary)]">{trip.startDate}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Active Trip Details & Diary */}
                    <div className="flex-1">
                      <div className="relative rounded-[32px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] mb-8 shadow-sm group">
                        <img src={activeTrip.heroImage || "https://images.unsplash.com/photo-1488646953014-85cb44e25828"} className="w-full h-[300px] object-cover opacity-60 transition-transform duration-1000 group-hover:scale-105" alt="Active Trip" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                        
                        <div className="absolute bottom-0 left-0 p-8 w-full flex flex-col md:flex-row justify-between items-end gap-6">
                          <div>
                            <div className="inline-block px-3 py-1 rounded-full bg-green-500/20 border border-green-500/50 text-green-400 text-[10px] font-black uppercase tracking-widest mb-4">
                              <span className="relative flex h-2 w-2 inline-block mr-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                              </span>
                              In Progress
                            </div>
                            <h2 className="text-4xl md:text-5xl font-black leading-none mb-2 text-white">{activeTrip.name}</h2>
                            <p className="text-white/70 font-bold"><i className="pi pi-map-marker" /> {activeTrip.destination}</p>
                          </div>
                          
                          <div className="flex gap-3">
                            <button onClick={() => generateCoverCard(activeTrip)} className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white transition-colors" title="Export Passport Card">
                              <i className="pi pi-id-card text-xl" />
                            </button>
                            <button onClick={() => generateRouteCard(activeTrip)} className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white transition-colors" title="Export Route Map">
                              <i className="pi pi-map text-xl" />
                            </button>
                            <button onClick={() => handleUpdateStatus(activeTrip._id, "completed")} className="h-12 px-6 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-wider hover:opacity-90 transition-opacity">
                              Mark Completed
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Travel Diary */}
                      <div className="rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-md p-6 md:p-10 shadow-sm">
                        <div className="flex justify-between items-center mb-8">
                          <div>
                            <h3 className="text-2xl font-black">Travel Diary</h3>
                            <p className="text-[var(--text-secondary)] font-medium text-sm">Capture memories as they happen.</p>
                          </div>
                          <button onClick={() => setIsDiaryOpen(!isDiaryOpen)} className="h-10 w-10 flex items-center justify-center rounded-xl bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:text-white hover:border-transparent transition-colors">
                            <i className={`pi ${isDiaryOpen ? 'pi-times' : 'pi-plus'}`} />
                          </button>
                        </div>

                        <AnimatePresence>
                          {isDiaryOpen && (
                            <motion.form 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden border-b border-[var(--border-subtle)] pb-8 mb-8"
                              onSubmit={handleAddDiaryEntry}
                            >
                              <div className="space-y-4 bg-[var(--bg-surface)] rounded-2xl p-6 border border-[var(--border-subtle)] shadow-inner">
                                <textarea
                                  value={diaryText}
                                  onChange={(e) => setDiaryText(e.target.value)}
                                  placeholder="What did you explore today?..."
                                  className="w-full bg-transparent border-none text-[var(--text-primary)] text-lg font-medium focus:ring-0 placeholder:text-[var(--text-secondary)] resize-none h-32 outline-none"
                                  required
                                />
                                <div className="flex flex-col md:flex-row gap-4 items-end">
                                  <div className="flex-1 w-full">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)] block mb-2">Date</span>
                                    <input 
                                      type="date" 
                                      value={diaryDate} 
                                      onChange={(e) => setDiaryDate(e.target.value)}
                                      className="w-full bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-[var(--text-primary)] font-bold focus:border-[var(--theme-primary)] focus:outline-none"
                                    />
                                  </div>
                                  <div className="flex-1 w-full">
                                    <DiaryPhotoUploader value={diaryPhoto} onChange={setDiaryPhoto} />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                  {editingEntryId && (
                                    <button type="button" onClick={cancelEdit} className="px-6 py-3 rounded-xl font-bold text-sm bg-[var(--bg-surface-raised)] hover:bg-[var(--border-subtle)] transition-colors">
                                      Cancel
                                    </button>
                                  )}
                                  <button type="submit" disabled={diaryLoading} className="px-8 py-3 rounded-xl font-black text-sm bg-[var(--text-primary)] text-[var(--bg-base)] hover:opacity-80 transition-opacity flex items-center gap-2">
                                    {diaryLoading ? <i className="pi pi-spin pi-spinner" /> : <i className="pi pi-check" />}
                                    {editingEntryId ? "Update Memory" : "Save Memory"}
                                  </button>
                                </div>
                              </div>
                            </motion.form>
                          )}
                        </AnimatePresence>

                        {/* Diary Entries List */}
                        <div className="space-y-6">
                          {(!activeTrip.diary || activeTrip.diary.length === 0) ? (
                            <p className="text-[var(--text-secondary)] text-center py-10 font-bold">No memories yet. Add your first photo or thought!</p>
                          ) : (
                            [...activeTrip.diary]
                              .sort((a, b) => new Date(b.date) - new Date(a.date))
                              .map((entry) => (
                                <div key={entry._id || entry.id} className="flex flex-col md:flex-row gap-6 p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:shadow-md transition-shadow group">
                                  <div className="md:w-[150px] shrink-0 border-r border-[var(--border-subtle)] pr-6">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)] block mb-1">Date</span>
                                    <span className="font-bold text-lg text-[var(--text-primary)]">{new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric'})}</span>
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-[var(--text-primary)]/90 font-medium leading-relaxed whitespace-pre-wrap text-lg mb-4">{entry.text}</p>
                                    {entry.photo && (
                                      <img src={entry.photo} alt="Memory" className="w-full md:w-2/3 h-64 object-cover rounded-2xl border border-[var(--border-subtle)] shadow-sm" />
                                    )}
                                  </div>
                                  <div className="flex flex-row md:flex-col gap-2 shrink-0 md:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEditDiaryEntry(entry)} className="h-10 w-10 bg-[var(--bg-surface-raised)] hover:bg-[var(--theme-primary)] hover:text-white rounded-xl flex items-center justify-center transition-colors">
                                      <i className="pi pi-pencil text-sm" />
                                    </button>
                                    <button onClick={() => handleDeleteDiaryEntry(entry._id || entry.id)} className="h-10 w-10 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl flex items-center justify-center transition-colors">
                                      <i className="pi pi-trash text-sm" />
                                    </button>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── COMPLETED ─────────────────────────────────────────────────── */}
            {activeTab === "completed" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {completedTrips.length === 0 ? (
                  <div className="md:col-span-2 lg:col-span-3 py-32 text-center rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-md">
                    <i className="pi pi-check-circle text-6xl text-[var(--text-secondary)]/50 mb-6 block" />
                    <h3 className="text-2xl font-black mb-2">No completed trips yet</h3>
                    <p className="text-[var(--text-secondary)] font-medium">Mark an active trip as completed to view your travel archives.</p>
                  </div>
                ) : (
                  completedTrips.map((trip) => (
                    <div key={trip._id} className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-xl overflow-hidden group hover:shadow-lg transition-all">
                      <div className="h-[200px] w-full relative">
                        <img src={trip.heroImage || "https://images.unsplash.com/photo-1488646953014-85cb44e25828"} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" alt="Past Trip" />
                        <div className="absolute inset-0 bg-black/50" />
                        <div className="absolute top-4 right-4 bg-white/10 backdrop-blur-md px-3 py-1 rounded-lg border border-white/20 text-white text-[10px] font-black uppercase tracking-widest shadow-sm">
                          Archived
                        </div>
                      </div>
                      <div className="p-6">
                        <h3 className="text-2xl font-black mb-1">{trip.name}</h3>
                        <p className="text-[var(--text-secondary)] font-bold text-sm mb-4">{trip.destination}</p>
                        
                        <div className="flex gap-2">
                          <button onClick={() => generateCoverCard(trip)} className="flex-1 py-3 bg-[var(--bg-surface-raised)] hover:bg-[var(--theme-primary)] hover:text-white rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 border border-[var(--border-subtle)]">
                            <i className="pi pi-id-card" /> Passport Card
                          </button>
                          <button onClick={() => generateRouteCard(trip)} className="flex-1 py-3 bg-[var(--bg-surface-raised)] hover:bg-[var(--theme-primary)] hover:text-white rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 border border-[var(--border-subtle)]">
                            <i className="pi pi-map" /> Route Map
                          </button>
                        </div>
                        <button onClick={() => handleDeleteTrip(trip._id)} className="w-full mt-2 py-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl font-bold text-xs transition-colors">
                          Delete Record
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
