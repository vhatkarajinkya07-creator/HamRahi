import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../services/api";
import TripMap from "../Itinerary/TripMap";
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
        headers: { "Content-Type": "multipart/form-data" }
      });
      onUpload(data.url);
    } catch (err) {
      setUploadError(err.response?.data?.message || "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-2" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => fileInputRef.current?.click(),
      disabled: uploading,
      className: "px-6 py-2.5 bg-[var(--theme-primary)] text-white rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg hover:shadow-[var(--theme-primary)]/40 transition-all disabled:opacity-50"
    },
    uploading ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-spin pi-spinner" }), " Uploading\u2026") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-image" }), " Add Photo")
  ), /* @__PURE__ */ React.createElement("input", { ref: fileInputRef, type: "file", accept: "image/*", className: "hidden", onChange: handleFileChange }), uploadError && /* @__PURE__ */ React.createElement("p", { className: "text-xs text-red-400" }, uploadError));
}
export default function Dashboard() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming");
  const [selectedActiveId, setSelectedActiveId] = useState(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [editingDay, setEditingDay] = useState(null);
  const [diaryText, setDiaryText] = useState("");
  const [diaryPhoto, setDiaryPhoto] = useState("");
  const [diaryLoading, setDiaryLoading] = useState(false);
  const [selectedCompletedTrip, setSelectedCompletedTrip] = useState(null);
  const [completedSelectedDay, setCompletedSelectedDay] = useState(1);
  const coverCanvasRef = useRef(null);
  const routeCanvasRef = useRef(null);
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
  const activeTrips = trips.filter((t) => t.status === "active");
  const activeTrip = activeTrips.find((t) => (t._id || t.id) === selectedActiveId) || activeTrips[0];
  const upcomingTrips = trips.filter((t) => t.status === "upcoming");
  const completedTrips = trips.filter((t) => t.status === "completed");
  const getDaysCountdown = (dateString) => {
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateString);
    const diff = Math.ceil((target - today) / (1e3 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };
  const handleUpdateStatus = async (tripId, newStatus) => {
    try {
      const { data } = await api.put(`/trips/${tripId}`, { status: newStatus });
      setTrips((prev) => prev.map((t) => t._id === tripId ? data : t));
      if (newStatus === "active") setActiveTab("active");
      if (newStatus === "completed") setActiveTab("completed");
    } catch (err) {
      setError(`Failed to update trip status.`);
    }
  };
  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Delete this trip?")) return;
    try {
      await api.delete(`/trips/${tripId}`).catch((err) => {
        if (err.response?.status !== 404) throw err;
      });
      setTrips((prev) => prev.filter((t) => t._id !== tripId && t.id !== tripId));
      try {
        const local = JSON.parse(localStorage.getItem("humrahi_client_itineraries") || "[]");
        const updatedLocal = local.filter((t) => t._id !== tripId && t.id !== tripId);
        localStorage.setItem("humrahi_client_itineraries", JSON.stringify(updatedLocal));
      } catch (e) {
      }
    } catch (err) {
      setError("Failed to delete trip.");
    }
  };
  const getDayNumberFromDate = (trip, entryDate) => {
    if (!trip.startDate) return -1;
    const start = new Date(trip.startDate);
    const current = new Date(entryDate);
    const diff = Math.ceil((current - start) / (1e3 * 60 * 60 * 24));
    return diff + 1;
  };
  const getDiaryEntryForDay = (trip, dayNumber) => {
    if (!trip || !trip.diary) return null;
    const start = new Date(trip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const targetDate = start.toISOString().split("T")[0];
    return trip.diary.find((entry) => entry.date === targetDate);
  };
  const handleSaveDiaryEntry = async (dayNumber) => {
    if (!activeTrip) return;
    setDiaryLoading(true);
    const start = new Date(activeTrip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const entryDate = start.toISOString().split("T")[0];
    const currentDiary = activeTrip.diary || [];
    const existingIndex = currentDiary.findIndex((e) => e.date === entryDate);
    let updatedDiary = [...currentDiary];
    if (existingIndex >= 0) {
      updatedDiary[existingIndex] = { ...updatedDiary[existingIndex], text: diaryText, photo: diaryPhoto };
    } else {
      updatedDiary.push({ date: entryDate, text: diaryText, photo: diaryPhoto });
    }
    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => t._id === activeTrip._id ? data : t));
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
    setDiaryPhoto(existingEntry ? existingEntry.photo || "" : "");
  };
  const deleteDiaryEntry = async (dayNumber) => {
    if (!activeTrip) return;
    const start = new Date(activeTrip.startDate);
    start.setDate(start.getDate() + (dayNumber - 1));
    const entryDate = start.toISOString().split("T")[0];
    const updatedDiary = (activeTrip.diary || []).filter((e) => e.date !== entryDate);
    try {
      const { data } = await api.put(`/trips/${activeTrip._id}`, { diary: updatedDiary });
      setTrips((prev) => prev.map((t) => t._id === activeTrip._id ? data : t));
    } catch (err) {
      setError("Failed to delete diary entry.");
    }
  };
  const handleAddGalleryPhoto = async (photoUrl) => {
    if (!activeTrip) return;
    try {
      const updatedPhotos = [...activeTrip.photos || [], photoUrl];
      const { data } = await api.put(`/trips/${activeTrip._id}`, { photos: updatedPhotos });
      setTrips((prev) => prev.map((t) => t._id === activeTrip._id ? data : t));
    } catch (err) {
      setError("Failed to add photo to gallery.");
    }
  };
  const allPhotos = activeTrip?.photos || [];
  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingTrips.length, icon: "pi-calendar" },
    { key: "active", label: "Active", count: activeTrips.length, icon: "pi-compass" },
    { key: "completed", label: "Past", count: completedTrips.length, icon: "pi-check-circle" }
  ];
  if (loading) {
    return /* @__PURE__ */ React.createElement("div", { className: "min-h-screen bg-transparent text-[var(--text-primary)] flex items-center justify-center" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-spin pi-compass text-6xl opacity-50" }));
  }
  return /* @__PURE__ */ React.createElement("section", { className: "min-h-screen bg-transparent text-[var(--text-primary)] pt-28 pb-32 font-sans overflow-x-hidden" }, /* @__PURE__ */ React.createElement("div", { className: "max-w-[1200px] mx-auto px-4 md:px-8" }, /* @__PURE__ */ React.createElement(motion.div, { initial: { opacity: 0, y: -20 }, animate: { opacity: 1, y: 0 }, className: "flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", { className: "text-5xl md:text-7xl font-black tracking-tighter leading-none mb-2" }, "My Trips."), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] font-bold tracking-wide" }, "Manage your itineraries and travel journals.")), /* @__PURE__ */ React.createElement("button", { onClick: () => navigate("/itinerary"), className: "group relative px-6 py-3.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black tracking-wider uppercase hover:scale-105 transition-transform duration-300" }, /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-sparkles" }), " Plan Custom Trip"))), error && /* @__PURE__ */ React.createElement("div", { className: "bg-red-500/10 text-red-400 px-6 py-4 rounded-xl font-bold mb-8 flex items-center gap-3" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-exclamation-triangle" }), " ", error), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2 mb-12 overflow-x-auto pb-2 border-b border-[var(--border-subtle)]" }, tabs.map((tab) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: tab.key,
      onClick: () => setActiveTab(tab.key),
      className: `relative px-6 py-4 font-bold text-sm tracking-wider uppercase transition-colors whitespace-nowrap flex items-center gap-2
                ${activeTab === tab.key ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}`
    },
    activeTab === tab.key && /* @__PURE__ */ React.createElement(motion.div, { layoutId: "activeTabIndicator", className: "absolute bottom-0 left-0 w-full h-1 bg-[var(--theme-primary)]", transition: { type: "spring", duration: 0.5 } }),
    /* @__PURE__ */ React.createElement("i", { className: `pi ${tab.icon}` }),
    " ",
    tab.label,
    " (",
    tab.count,
    ")"
  ))), /* @__PURE__ */ React.createElement(AnimatePresence, { mode: "wait" }, /* @__PURE__ */ React.createElement(motion.div, { key: activeTab, initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.3 } }, activeTab === "upcoming" && /* @__PURE__ */ React.createElement("div", { className: "grid gap-6 md:grid-cols-2" }, upcomingTrips.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "md:col-span-2 py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl shadow-sm" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-calendar-plus text-5xl opacity-30 mb-4 block" }), /* @__PURE__ */ React.createElement("h3", { className: "text-xl font-bold mb-2" }, "No upcoming trips"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-6 max-w-sm mx-auto" }, "Generate a personalized itinerary and save it to your dashboard."), /* @__PURE__ */ React.createElement("button", { onClick: () => navigate("/itinerary"), className: "px-6 py-2 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-lg font-bold text-sm hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white transition-all" }, "Create Itinerary")) : upcomingTrips.map((trip) => /* @__PURE__ */ React.createElement("div", { key: trip._id, className: "p-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl flex flex-col gap-6 hover:shadow-lg transition-shadow" }, /* @__PURE__ */ React.createElement("img", { src: trip.heroImage, alt: trip.destination, className: "w-full h-48 object-cover rounded-2xl border border-[var(--border-subtle)]" }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-start mb-2" }, /* @__PURE__ */ React.createElement("h2", { className: "text-2xl font-black" }, trip.name), /* @__PURE__ */ React.createElement("span", { className: "bg-[var(--bg-surface-raised)] px-3 py-1 rounded-full text-xs font-bold" }, getDaysCountdown(trip.startDate), " days left")), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-4" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-map-marker" }), " ", trip.destination), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm line-clamp-2" }, trip.itinerarySummary)), /* @__PURE__ */ React.createElement("div", { className: "mt-auto pt-4 border-t border-[var(--border-subtle)] flex gap-2 justify-between items-center" }, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-bold text-[var(--text-secondary)]" }, trip.startDate, " \u2014 ", trip.endDate), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: () => handleDeleteTrip(trip._id), className: "h-9 w-9 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-trash text-sm" })), /* @__PURE__ */ React.createElement("button", { onClick: () => handleUpdateStatus(trip._id, "active"), className: "h-9 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] text-xs font-bold uppercase hover:opacity-80 transition-opacity" }, "Start Trip")))))), activeTab === "active" && /* @__PURE__ */ React.createElement("div", { className: "space-y-12" }, activeTrips.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl shadow-sm" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-compass text-5xl opacity-30 mb-4 block" }), /* @__PURE__ */ React.createElement("h3", { className: "text-xl font-bold mb-2" }, "No active journeys"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm" }, "Start an upcoming trip to unlock the live travel journal.")) : /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-16" }, activeTrips.length > 1 && /* @__PURE__ */ React.createElement("div", { className: "flex gap-2 overflow-x-auto pb-2" }, activeTrips.map((trip) => /* @__PURE__ */ React.createElement("button", { key: trip._id, onClick: () => setSelectedActiveId(trip._id), className: `px-4 py-2 rounded-xl border text-sm font-bold ${activeTrip._id === trip._id ? "bg-[var(--bg-surface-raised)] border-[var(--theme-primary)]" : "border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]"}` }, trip.name))), /* @__PURE__ */ React.createElement("div", { className: "relative w-full h-[400px] md:h-[500px] rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-xl group" }, /* @__PURE__ */ React.createElement("img", { src: activeTrip.heroImage, className: "absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105", alt: "Hero" }), /* @__PURE__ */ React.createElement("div", { className: "absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" }), /* @__PURE__ */ React.createElement("div", { className: "absolute top-6 right-6 flex gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: () => handleDeleteTrip(activeTrip._id), className: "px-4 py-2 bg-red-500/20 backdrop-blur-md border border-red-500/50 rounded-lg text-red-100 font-bold text-xs hover:bg-red-500 hover:text-white transition-colors" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-trash" })), /* @__PURE__ */ React.createElement("button", { onClick: () => handleUpdateStatus(activeTrip._id, "completed"), className: "px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white font-bold text-xs hover:bg-white/30 transition-colors" }, "Mark Completed")), /* @__PURE__ */ React.createElement("div", { className: "absolute bottom-8 left-8 right-8" }, /* @__PURE__ */ React.createElement("span", { className: "inline-block px-3 py-1 rounded-full bg-green-500/20 border border-green-500/50 text-green-400 text-[10px] font-black uppercase tracking-widest mb-3" }, /* @__PURE__ */ React.createElement("span", { className: "animate-ping inline-flex h-2 w-2 rounded-full bg-green-400 mr-2" }), " Live Journey"), /* @__PURE__ */ React.createElement("h2", { className: "text-5xl md:text-7xl font-black text-white leading-none mb-2" }, activeTrip.name), /* @__PURE__ */ React.createElement("div", { className: "flex gap-4 text-white/70 font-bold text-sm" }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-map-marker" }), " ", activeTrip.destination), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-calendar" }), " ", activeTrip.startDate, " \u2014 ", activeTrip.endDate)))), /* @__PURE__ */ React.createElement("div", { className: "flex gap-3 overflow-x-auto pb-4 hide-scrollbar" }, Array.from({ length: activeTrip.daysCount }).map((_, idx) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: idx,
      onClick: () => setSelectedDay(idx + 1),
      className: `px-6 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${selectedDay === idx + 1 ? "bg-[var(--text-primary)] text-[var(--bg-base)] shadow-[0_4px_15px_rgba(0,0,0,0.3)] scale-105" : "bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white"}`
    },
    "Day ",
    idx + 1
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid lg:grid-cols-[1fr_1.5fr] gap-12 items-start" }, /* @__PURE__ */ React.createElement("div", { className: "sticky top-28 space-y-6" }, activeTrip.destinationCoordinates && /* @__PURE__ */ React.createElement("div", { className: "h-[400px] w-full rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-lg relative z-0" }, /* @__PURE__ */ React.createElement(
    TripMap,
    {
      start: activeTrip.startLocation,
      destination: { ...activeTrip.destinationCoordinates, name: activeTrip.destination }
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "bg-[var(--bg-surface)]/40 p-6 rounded-[32px] border border-[var(--border-subtle)] backdrop-blur-md" }, /* @__PURE__ */ React.createElement("h3", { className: "text-3xl font-black mb-2" }, "Itinerary"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-8" }, "Your day-by-day plan."), /* @__PURE__ */ React.createElement("div", { className: "space-y-6" }, !activeTrip.days || activeTrip.days.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "text-sm opacity-50" }, "No itinerary generated for this trip.") : activeTrip.days.filter((d) => d.day === selectedDay).map((dayObj, index) => /* @__PURE__ */ React.createElement("div", { key: index, className: "relative pl-6 border-l-2 border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("div", { className: "absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-primary)]" }), /* @__PURE__ */ React.createElement("h4", { className: "text-xl font-black mb-1" }, dayObj.day === 0 ? "Travel Day" : `Day ${dayObj.day}`), /* @__PURE__ */ React.createElement("h5", { className: "text-sm font-bold text-[var(--theme-primary)] mb-4" }, dayObj.title), /* @__PURE__ */ React.createElement("div", { className: "space-y-4" }, dayObj.activities.map((act, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "bg-[var(--bg-base)] p-3 rounded-xl border border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("span", { className: "text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]" }, act.time), /* @__PURE__ */ React.createElement("p", { className: "font-bold text-sm mt-1" }, act.activity), act.description && /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-[var(--text-secondary)] mt-1 opacity-80" }, act.description))))))))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-4xl font-black mb-2" }, "Travel Diary"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-8" }, "Log your memories directly against your itinerary days."), /* @__PURE__ */ React.createElement("div", { className: "space-y-8" }, Array.from({ length: activeTrip.daysCount }).filter((_, idx) => idx + 1 === selectedDay).map((_, idx) => {
    const dayNumber = selectedDay;
    const existingEntry = getDiaryEntryForDay(activeTrip, dayNumber);
    const isEditing = editingDay === dayNumber;
    return /* @__PURE__ */ React.createElement("div", { key: dayNumber, className: "bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 md:p-8 rounded-[32px] border border-[var(--border-subtle)] shadow-sm" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center mb-6" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h4", { className: "text-2xl font-black" }, "Day ", dayNumber), /* @__PURE__ */ React.createElement("span", { className: "text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider" }, new Date(new Date(activeTrip.startDate).getTime() + (dayNumber - 1) * 24 * 60 * 60 * 1e3).toLocaleDateString(void 0, { weekday: "long", month: "short", day: "numeric" }))), !isEditing && /* @__PURE__ */ React.createElement("button", { onClick: () => startEditingDay(dayNumber, existingEntry), className: "h-10 w-10 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-center hover:bg-[var(--theme-primary)] hover:text-white transition-colors" }, /* @__PURE__ */ React.createElement("i", { className: `pi ${existingEntry ? "pi-pencil" : "pi-plus"}` }))), /* @__PURE__ */ React.createElement(AnimatePresence, { mode: "wait" }, isEditing ? /* @__PURE__ */ React.createElement(
      motion.form,
      {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 },
        onSubmit: (e) => {
          e.preventDefault();
          handleSaveDiaryEntry(dayNumber);
        }
      },
      /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-5 w-full" }, /* @__PURE__ */ React.createElement(
        "textarea",
        {
          value: diaryText,
          onChange: (e) => setDiaryText(e.target.value),
          placeholder: "What happened today?...",
          className: "w-full h-full min-h-[160px] bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-2xl p-4 font-medium focus:border-[var(--theme-primary)] focus:outline-none resize-none",
          required: true
        }
      ), /* @__PURE__ */ React.createElement("div", { className: "bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-5 w-full" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center mb-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h5", { className: "font-bold text-sm" }, "Add a Memory Photo"), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-[var(--text-secondary)]" }, "Attach a picture to this specific day.")), /* @__PURE__ */ React.createElement(GalleryPhotoUploader, { onUpload: (url) => setDiaryPhoto(url) })), diaryPhoto && /* @__PURE__ */ React.createElement("div", { className: "relative rounded-xl overflow-hidden border border-[var(--border-subtle)] inline-block mt-2 group" }, /* @__PURE__ */ React.createElement("img", { src: diaryPhoto, alt: "Uploaded preview", className: "h-32 w-auto object-cover" }), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => setDiaryPhoto(""),
          className: "absolute top-2 right-2 h-7 w-7 bg-red-500/80 backdrop-blur-md rounded-full text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
        },
        /* @__PURE__ */ React.createElement("i", { className: "pi pi-times text-xs" })
      )))),
      /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-3 mt-4" }, existingEntry && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => deleteDiaryEntry(dayNumber), className: "px-5 py-2.5 bg-red-500/10 text-red-500 rounded-xl font-bold text-sm hover:bg-red-500 hover:text-white transition-colors" }, "Delete"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setEditingDay(null), className: "px-5 py-2.5 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-xl font-bold text-sm" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: diaryLoading, className: "px-6 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold text-sm flex items-center gap-2" }, diaryLoading ? /* @__PURE__ */ React.createElement("i", { className: "pi pi-spin pi-spinner" }) : /* @__PURE__ */ React.createElement("i", { className: "pi pi-check" }), " Save Memory"))
    ) : existingEntry ? /* @__PURE__ */ React.createElement(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "flex flex-col gap-4" }, existingEntry.photo && /* @__PURE__ */ React.createElement("img", { src: existingEntry.photo, alt: `Day ${dayNumber}`, className: "w-full max-h-[400px] object-cover rounded-2xl border border-[var(--border-subtle)]" }), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-primary)]/90 font-medium whitespace-pre-wrap leading-relaxed" }, existingEntry.text)) : /* @__PURE__ */ React.createElement(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, className: "py-6 flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-subtle)] rounded-2xl opacity-50" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-book text-3xl mb-2" }), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold" }, "No memories written yet."))));
  })))), /* @__PURE__ */ React.createElement("div", { className: "mt-8 pt-12 border-t border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-end mb-8" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-4xl font-black mb-2" }, "Photo Gallery"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm" }, "All memories captured during this trip.")), /* @__PURE__ */ React.createElement(GalleryPhotoUploader, { onUpload: handleAddGalleryPhoto })), allPhotos.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "py-20 text-center rounded-3xl border border-dashed border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-images text-4xl opacity-30 mb-2 block" }), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm font-bold" }, "No photos added. Upload photos in your daily diary.")) : /* @__PURE__ */ React.createElement("div", { className: "columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4" }, allPhotos.map((photoUrl, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "relative group rounded-2xl overflow-hidden border border-[var(--border-subtle)] break-inside-avoid" }, /* @__PURE__ */ React.createElement("img", { src: photoUrl, alt: `Memory ${i}`, className: "w-full h-auto transition-transform duration-500 group-hover:scale-105" }))))))), activeTab === "completed" && /* @__PURE__ */ React.createElement("div", null, selectedCompletedTrip ? (
    /* ═══ COMPLETED TRIP DIARY VIEWER (READ-ONLY) ═══ */
    /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-16" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => {
          setSelectedCompletedTrip(null);
          setCompletedSelectedDay(1);
        },
        className: "self-start flex items-center gap-2 text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group"
      },
      /* @__PURE__ */ React.createElement("i", { className: "pi pi-arrow-left transition-transform group-hover:-translate-x-1" }),
      "Back to Completed Trips"
    ), /* @__PURE__ */ React.createElement("div", { className: "relative w-full h-[400px] md:h-[500px] rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-xl" }, /* @__PURE__ */ React.createElement("img", { src: selectedCompletedTrip.heroImage, className: "absolute inset-0 w-full h-full object-cover", alt: "Trip" }), /* @__PURE__ */ React.createElement("div", { className: "absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" }), /* @__PURE__ */ React.createElement("div", { className: "absolute top-6 right-6" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest backdrop-blur-md" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-check-circle" }), " Trip Completed")), /* @__PURE__ */ React.createElement("div", { className: "absolute bottom-8 left-8 right-8" }, /* @__PURE__ */ React.createElement("h2", { className: "text-5xl md:text-7xl font-black text-white leading-none mb-3" }, selectedCompletedTrip.name), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-4 text-white/70 font-bold text-sm" }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-map-marker" }), " ", selectedCompletedTrip.destination), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-calendar" }), " ", selectedCompletedTrip.startDate, " \u2014 ", selectedCompletedTrip.endDate), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("i", { className: "pi pi-clock" }), " ", selectedCompletedTrip.daysCount, " Days"), selectedCompletedTrip.diary?.length > 0 && /* @__PURE__ */ React.createElement("span", null, "\u{1F4D6} ", selectedCompletedTrip.diary.length, " ", selectedCompletedTrip.diary.length === 1 ? "Entry" : "Entries"), selectedCompletedTrip.photos?.length > 0 && /* @__PURE__ */ React.createElement("span", null, "\u{1F4F7} ", selectedCompletedTrip.photos.length, " Photos")))), /* @__PURE__ */ React.createElement("div", { className: "flex gap-3 overflow-x-auto pb-4 hide-scrollbar" }, Array.from({ length: selectedCompletedTrip.daysCount }).map((_, idx) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: idx,
        onClick: () => setCompletedSelectedDay(idx + 1),
        className: `px-6 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${completedSelectedDay === idx + 1 ? "bg-[var(--text-primary)] text-[var(--bg-base)] shadow-[0_4px_15px_rgba(0,0,0,0.3)] scale-105" : "bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:text-white"}`
      },
      "Day ",
      idx + 1
    ))), /* @__PURE__ */ React.createElement("div", { className: "grid lg:grid-cols-[1fr_1.5fr] gap-12 items-start" }, /* @__PURE__ */ React.createElement("div", { className: "sticky top-28 space-y-6" }, selectedCompletedTrip.destinationCoordinates && /* @__PURE__ */ React.createElement("div", { className: "h-[400px] w-full rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-lg relative z-0" }, /* @__PURE__ */ React.createElement(
      TripMap,
      {
        start: selectedCompletedTrip.startLocation,
        destination: { ...selectedCompletedTrip.destinationCoordinates, name: selectedCompletedTrip.destination }
      }
    )), /* @__PURE__ */ React.createElement("div", { className: "bg-[var(--bg-surface)]/40 p-6 rounded-[32px] border border-[var(--border-subtle)] backdrop-blur-md" }, /* @__PURE__ */ React.createElement("h3", { className: "text-3xl font-black mb-2" }, "Itinerary"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-8" }, "Your day-by-day plan."), /* @__PURE__ */ React.createElement("div", { className: "space-y-6" }, !selectedCompletedTrip.days || selectedCompletedTrip.days.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "text-sm opacity-50" }, "No itinerary was generated for this trip.") : selectedCompletedTrip.days.filter((d) => d.day === completedSelectedDay).map((dayObj, index) => /* @__PURE__ */ React.createElement("div", { key: index, className: "relative pl-6 border-l-2 border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("div", { className: "absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-primary)]" }), /* @__PURE__ */ React.createElement("h4", { className: "text-xl font-black mb-1" }, dayObj.day === 0 ? "Travel Day" : `Day ${dayObj.day}`), /* @__PURE__ */ React.createElement("h5", { className: "text-sm font-bold text-[var(--theme-primary)] mb-4" }, dayObj.title), /* @__PURE__ */ React.createElement("div", { className: "space-y-4" }, dayObj.activities.map((act, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "bg-[var(--bg-base)] p-3 rounded-xl border border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("span", { className: "text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]" }, act.time), /* @__PURE__ */ React.createElement("p", { className: "font-bold text-sm mt-1" }, act.activity), act.description && /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-[var(--text-secondary)] mt-1 opacity-80" }, act.description))))))))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-4xl font-black mb-2" }, "Travel Diary"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm mb-8" }, "Your memories from this journey."), /* @__PURE__ */ React.createElement("div", { className: "space-y-8" }, Array.from({ length: selectedCompletedTrip.daysCount }).filter((_, idx) => idx + 1 === completedSelectedDay).map(() => {
      const dayNumber = completedSelectedDay;
      const existingEntry = getDiaryEntryForDay(selectedCompletedTrip, dayNumber);
      return /* @__PURE__ */ React.createElement("div", { key: dayNumber, className: "bg-[var(--bg-surface)] p-6 md:p-8 rounded-[32px] border border-[var(--border-subtle)] shadow-sm" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center mb-6" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h4", { className: "text-2xl font-black" }, "Day ", dayNumber), /* @__PURE__ */ React.createElement("span", { className: "text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider" }, new Date(new Date(selectedCompletedTrip.startDate).getTime() + (dayNumber - 1) * 24 * 60 * 60 * 1e3).toLocaleDateString(void 0, { weekday: "long", month: "short", day: "numeric" }))), existingEntry && /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-check" }), " Memory Saved")), existingEntry ? /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-4" }, existingEntry.photo && /* @__PURE__ */ React.createElement("img", { src: existingEntry.photo, alt: `Day ${dayNumber}`, className: "w-full max-h-[400px] object-cover rounded-2xl border border-[var(--border-subtle)]" }), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-primary)]/90 font-medium whitespace-pre-wrap leading-relaxed" }, existingEntry.text)) : /* @__PURE__ */ React.createElement("div", { className: "py-6 flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-subtle)] rounded-2xl opacity-50" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-book text-3xl mb-2" }), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold" }, "No memories written for this day.")));
    })))), /* @__PURE__ */ React.createElement("div", { className: "mt-8 pt-12 border-t border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("div", { className: "mb-8" }, /* @__PURE__ */ React.createElement("h3", { className: "text-4xl font-black mb-2" }, "\u{1F4F7} Trip Memories"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm" }, "All photos captured during this journey.")), (selectedCompletedTrip.photos?.length || 0) === 0 ? /* @__PURE__ */ React.createElement("div", { className: "py-20 text-center rounded-3xl border border-dashed border-[var(--border-subtle)]" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-images text-4xl opacity-30 mb-2 block" }), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm font-bold" }, "No photos were captured during this trip.")) : /* @__PURE__ */ React.createElement("div", { className: "columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4" }, selectedCompletedTrip.photos.map((photoUrl, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "relative group rounded-2xl overflow-hidden border border-[var(--border-subtle)] break-inside-avoid" }, /* @__PURE__ */ React.createElement("img", { src: photoUrl, alt: `Memory ${i + 1}`, className: "w-full h-auto transition-transform duration-500 group-hover:scale-105" }))))))
  ) : (
    /* ═══ COMPLETED TRIPS GRID ═══ */
    /* @__PURE__ */ React.createElement("div", { className: "grid gap-6 md:grid-cols-2 lg:grid-cols-3" }, completedTrips.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "md:col-span-2 lg:col-span-3 py-24 text-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-check-circle text-5xl opacity-30 mb-4 block" }), /* @__PURE__ */ React.createElement("h3", { className: "text-xl font-bold mb-2" }, "No completed trips"), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] text-sm" }, "Mark an active trip as completed to view it here.")) : completedTrips.map((trip) => {
      const diaryCount = trip.diary?.length || 0;
      const photoCount = trip.photos?.length || 0;
      const hasDiary = diaryCount > 0 || photoCount > 0;
      return /* @__PURE__ */ React.createElement("div", { key: trip._id, className: "rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden group hover:shadow-xl transition-shadow duration-500" }, /* @__PURE__ */ React.createElement("div", { className: "h-48 relative" }, /* @__PURE__ */ React.createElement("img", { src: trip.heroImage, className: "w-full h-full object-cover grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700", alt: "Past Trip" }), /* @__PURE__ */ React.createElement("div", { className: "absolute top-4 right-4 inline-flex items-center gap-1.5 bg-emerald-600/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-emerald-400/30 text-white text-[10px] font-black uppercase tracking-widest" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-check-circle text-[10px]" }), " Completed")), /* @__PURE__ */ React.createElement("div", { className: "p-6 flex flex-col gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-2xl font-black mb-1" }, trip.name), /* @__PURE__ */ React.createElement("p", { className: "text-[var(--text-secondary)] font-bold text-sm" }, /* @__PURE__ */ React.createElement("i", { className: "pi pi-calendar" }), " ", trip.startDate, " \u2014 ", trip.endDate)), /* @__PURE__ */ React.createElement("div", { className: "flex gap-4 text-xs font-bold text-[var(--text-secondary)]" }, diaryCount > 0 && /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-1.5" }, "\u{1F4D6} ", diaryCount, " ", diaryCount === 1 ? "Entry" : "Entries"), photoCount > 0 && /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-1.5" }, "\u{1F4F7} ", photoCount, " Photos"), !hasDiary && /* @__PURE__ */ React.createElement("span", { className: "opacity-50" }, "No diary entries")), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-2 mt-auto" }, hasDiary && /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: () => {
            setSelectedCompletedTrip(trip);
            setCompletedSelectedDay(1);
          },
          className: "w-full py-2.5 bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/20 text-[var(--theme-primary)] rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-[var(--theme-primary)] hover:text-white transition-colors"
        },
        /* @__PURE__ */ React.createElement("i", { className: "pi pi-book" }),
        " View Travel Diary"
      ), /* @__PURE__ */ React.createElement("button", { onClick: () => handleDeleteTrip(trip._id), className: "w-full py-2.5 bg-red-500/10 text-red-500 rounded-xl font-bold text-xs hover:bg-red-500 hover:text-white transition-colors" }, "Delete Trip"))));
    }))
  ))))));
}
