// Profile.jsx — Production-Ready Profile & Cover Image Upload Experience
import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { Dropdown } from "primereact/dropdown";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import api from "../../services/api";
import ImageCropModal from "../../components/ImageCropModal/ImageCropModal";
import ImageViewerModal from "../../components/ImageViewerModal/ImageViewerModal";
import { getOptimizedImageUrl, getCacheBustUrl } from "../../utils/cloudinaryUrl";

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState("dna");
  const [wishlist, setWishlist] = useState([]);
  const [trips, setTrips] = useState([]);
  const [dna, setDna] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [imageRefreshing, setImageRefreshing] = useState(false);

  // Hidden File Inputs Refs
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  // Menu Dropdown Popover States
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);

  // Image Modal States
  const [cropModal, setCropModal] = useState({
    isOpen: false,
    imageSrc: null,
    type: "avatar" // "avatar" | "cover"
  });

  const [viewerModal, setViewerModal] = useState({
    isOpen: false,
    imageSrc: null,
    title: "Full Size View"
  });

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    username: user?.username || "",
    bio: user?.bio || "",
    country: user?.country || "",
    location: user?.location || "",
    travelLevel: user?.travelLevel || "Explorer",
    instagram: user?.socialLinks?.instagram || "",
    twitter: user?.socialLinks?.twitter || "",
    website: user?.socialLinks?.website || "",
    isProfilePublic: user?.isProfilePublic !== false,
  });

  const [passwordForm, setPasswordForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  // Username validation state
  const [usernameCheck, setUsernameCheck] = useState({
    loading: false,
    available: null,
    message: "",
    suggestions: []
  });

  // Sync form with user object updates
  useEffect(() => {
    if (user) {
      setSettingsForm({
        name: user.name || "",
        email: user.email || "",
        username: user.username || "",
        bio: user.bio || "",
        country: user.country || "",
        location: user.location || "",
        travelLevel: user.travelLevel || "Explorer",
        instagram: user.socialLinks?.instagram || "",
        twitter: user.socialLinks?.twitter || "",
        website: user.socialLinks?.website || "",
        isProfilePublic: user.isProfilePublic !== false,
      });
    }
  }, [user]);

  // Real-time Username Check
  useEffect(() => {
    const rawUser = settingsForm.username.trim().toLowerCase();
    if (!rawUser || rawUser === user?.username) {
      setUsernameCheck({ loading: false, available: null, message: "", suggestions: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setUsernameCheck((prev) => ({ ...prev, loading: true }));
      try {
        const { data } = await api.get("/users/check-username", { params: { username: rawUser } });
        setUsernameCheck({
          loading: false,
          available: data.available,
          message: data.message,
          suggestions: data.suggestions || []
        });
      } catch {
        setUsernameCheck({ loading: false, available: false, message: "Error checking username", suggestions: [] });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [settingsForm.username, user?.username]);

  // Fetch wishlist + trips and compute DNA
  useEffect(() => {
    async function fetchProfileData() {
      setDataLoading(true);
      try {
        const [{ data: wishlistData }, { data: tripsData }] = await Promise.all([
          api.get("/wishlist"),
          api.get("/trips"),
        ]);

        setWishlist(Array.isArray(wishlistData) ? wishlistData : []);
        setTrips(Array.isArray(tripsData) ? tripsData : []);

        const counts = {};
        let total = 0;
        wishlistData.forEach((item) => {
          const tags = item.basicInfo?.tags || [];
          tags.forEach((tag) => {
            const normalized = tag.trim();
            if (!normalized) return;
            counts[normalized] = (counts[normalized] || 0) + 1;
            total++;
          });
        });

        const computedDna =
          total === 0
            ? []
            : Object.entries(counts)
                .map(([name, count]) => ({
                  name,
                  percentage: Math.round((count / total) * 100),
                  count,
                }))
                .sort((a, b) => b.percentage - a.percentage)
                .slice(0, 6);

        setDna(computedDna);
      } catch (err) {
        console.error("Could not fetch profile data:", err);
      } finally {
        setDataLoading(false);
      }
    }
    fetchProfileData();
  }, []);

  // Badges computation
  const badges = useMemo(() => {
    const wishlistPlaceIds = new Set(wishlist.map((w) => w.placeId || w.id));
    const tripPlaceIds = new Set(trips.map((t) => t.placeId));
    const allPlaceIds = new Set([...wishlistPlaceIds, ...tripPlaceIds]);

    const placeTags = {};
    wishlist.forEach((w) => {
      placeTags[w.placeId || w.id] = (w.basicInfo?.tags || []).map((t) => t.toLowerCase());
    });
    trips.forEach((t) => {
      if (!placeTags[t.placeId]) {
        placeTags[t.placeId] = [t.destination?.toLowerCase(), t.country?.toLowerCase()].filter(Boolean);
      }
    });

    const countByTag = (...patterns) => {
      let count = 0;
      allPlaceIds.forEach((placeId) => {
        const tags = placeTags[placeId] || [];
        if (patterns.some((p) => tags.some((tag) => tag.includes(p.toLowerCase())))) {
          count++;
        }
      });
      return count;
    };

    const beachCount = countByTag("beach", "island", "coast", "sea");
    const mountainCount = countByTag("mountain", "alpine", "hill", "peak", "trek");
    const cityCount = countByTag("city", "urban", "metro", "capital");
    const totalDiaryLogs = trips.reduce((sum, t) => sum + (t.diary?.length || 0), 0);
    const completedTrips = trips.filter((t) => t.status === "completed").length;
    const activeTrips = trips.filter((t) => t.status === "active").length;
    const uniqueCountries = new Set(trips.map((t) => t.country).filter(Boolean)).size;

    return [
      { id: "first-stamp", name: "First Stamp", description: "Complete your first trip", icon: "pi-check-circle", color: "text-teal-400 border-teal-400/30 bg-teal-400/10", unlocked: completedTrips >= 1, progress: `${completedTrips}/1` },
      { id: "active-explorer", name: "Active Explorer", description: "Have at least 1 active trip", icon: "pi-play-circle", color: "text-red-400 border-red-400/30 bg-red-400/10", unlocked: activeTrips >= 1, progress: `${activeTrips}/1` },
      { id: "globetrotter", name: "Globetrotter", description: `Plan ${trips.length}/5 AI itineraries`, icon: "pi-globe", color: "text-sky-400 border-sky-400/30 bg-sky-400/10", unlocked: trips.length >= 5, progress: `${trips.length}/5` },
      { id: "world-traveler", name: "World Traveler", description: `Visit ${uniqueCountries}/3 different countries`, icon: "pi-map", color: "text-cyan-400 border-cyan-400/30 bg-cyan-400/10", unlocked: uniqueCountries >= 3, progress: `${uniqueCountries}/3` },
      { id: "beach-bum", name: "Beach Bum", description: `Save/plan ${beachCount}/3 beach spots`, icon: "pi-sun", color: "text-amber-400 border-amber-400/30 bg-amber-400/10", unlocked: beachCount >= 3, progress: `${beachCount}/3` },
      { id: "alpine-king", name: "Alpine King", description: `Save/plan ${mountainCount}/3 mountain spots`, icon: "pi-compass", color: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10", unlocked: mountainCount >= 3, progress: `${mountainCount}/3` },
      { id: "travel-writer", name: "Travel Writer", description: `Write ${totalDiaryLogs}/3 diary entries`, icon: "pi-pencil", color: "text-rose-400 border-rose-400/30 bg-rose-400/10", unlocked: totalDiaryLogs >= 3, progress: `${totalDiaryLogs}/3` }
    ];
  }, [wishlist, trips]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  // ─── File Selection Handlers ──────────────────────────────────────────────
  const handleFileSelect = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size <= 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "Image file size must be less than 5 MB." });
      return;
    }

    // Validate type
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage({ type: "error", text: "Supported formats are JPG, JPEG, PNG, and WEBP." });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setCropModal({
      isOpen: true,
      imageSrc: previewUrl,
      type
    });

    // Reset file input so re-selecting same file works
    e.target.value = "";
  };

  // ─── Crop Modal Save Handler ──────────────────────────────────────────────
  const handleCropSave = async (croppedFile, onProgress) => {
    const formData = new FormData();
    formData.append("photo", croppedFile);

    // 1. Upload Blob to Cloudinary
    const { data: uploadRes } = await api.post("/upload/photo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      }
    });

    const newImageObj = {
      url: uploadRes.url,
      publicId: uploadRes.publicId
    };

    // 2. Submit update to profile endpoint
    setImageRefreshing(true);
    const payload = cropModal.type === "avatar"
      ? { profilePicture: newImageObj }
      : { coverPhoto: newImageObj };

    await api.put("/auth/profile", payload);
    await refreshUser();

    setImageRefreshing(false);
    setCropModal({ isOpen: false, imageSrc: null, type: "avatar" });
    setMessage({
      type: "success",
      text: `${cropModal.type === "avatar" ? "Profile picture" : "Cover banner"} updated successfully!`
    });
  };

  // ─── Remove Image Handler ──────────────────────────────────────────────────
  const handleRemoveImage = async (type) => {
    if (!window.confirm(`Are you sure you want to remove your ${type === "avatar" ? "profile photo" : "cover banner"}?`)) {
      return;
    }

    setImageRefreshing(true);
    try {
      const payload = type === "avatar"
        ? { profilePicture: { url: "", publicId: "" } }
        : { coverPhoto: { url: "", publicId: "" } };

      await api.put("/auth/profile", payload);
      await refreshUser();
      setMessage({
        type: "success",
        text: `${type === "avatar" ? "Profile photo" : "Cover banner"} removed.`
      });
    } catch (err) {
      console.error("Error removing image:", err);
      setMessage({ type: "error", text: "Failed to remove image." });
    } finally {
      setImageRefreshing(false);
      setAvatarMenuOpen(false);
      setCoverMenuOpen(false);
    }
  };

  // ─── Account Settings submit ───────────────────────────────────────────────
  const handleSettingsUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      await api.put("/auth/profile", {
        name: settingsForm.name,
        email: settingsForm.email,
        username: settingsForm.username,
        bio: settingsForm.bio,
        country: settingsForm.country,
        location: settingsForm.location,
        travelLevel: settingsForm.travelLevel,
        isProfilePublic: settingsForm.isProfilePublic,
        socialLinks: {
          instagram: settingsForm.instagram,
          twitter: settingsForm.twitter,
          website: settingsForm.website
        }
      });
      await refreshUser();
      setMessage({ type: "success", text: "Settings saved successfully!" });
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const { data } = await api.put("/auth/password", {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });
      setMessage({ type: "success", text: data.message || "Password changed successfully." });
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Failed to change password." });
    } finally {
      setSaving(false);
    }
  };

  const dnaColors = ["#6366f1", "#06b6d4", "#f59e0b", "#10b981", "#f43f5e", "#a78bfa"];
  const travelLevels = ["Explorer", "Globetrotter", "Nomad", "Voyager", "Trailblazer"];

  // Image URLs with transformations & cache busting
  const coverUrl = getCacheBustUrl(getOptimizedImageUrl(user?.coverPhoto, "cover"));
  const avatarUrl = getCacheBustUrl(getOptimizedImageUrl(user?.profilePicture, "avatar"));
  const initial = (user?.name || user?.username || "T").charAt(0).toUpperCase();

  return (
    <section className="min-h-screen bg-transparent text-[var(--text-primary)] px-5 pb-20 pt-[110px] transition-colors duration-300">
      
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={avatarInputRef}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFileSelect(e, "avatar")}
      />
      <input
        type="file"
        ref={coverInputRef}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFileSelect(e, "cover")}
      />

      <div className="mx-auto max-w-[1080px]">

        {/* Global Toast Message */}
        {message.text && (
          <div className="mb-6">
            <Message severity={message.type} text={message.text} className="w-full" />
          </div>
        )}

        {/* Onboarding Banner for users missing username */}
        {!user?.username && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <i className="pi pi-sparkles text-2xl text-amber-400" />
              <div>
                <h4 className="font-bold text-sm text-[var(--text-primary)]">
                  Unlock Your Public Traveler Profile
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Choose your unique @username in Settings to let fellow travelers find & connect with you.
                </p>
              </div>
            </div>
            <Button
              label="Set Username"
              icon="pi pi-user-plus"
              onClick={() => setActiveTab("settings")}
              className="shrink-0 font-bold"
            />
          </div>
        )}

        {/* ── LinkedIn-Style Cover Banner Header ──────────────────────────── */}
        <div className="relative h-[220px] sm:h-[280px] w-full rounded-[32px] overflow-hidden bg-gradient-to-r from-[var(--theme-primary)] via-[var(--color-violet)] to-[var(--color-sky)] shadow-lg group">
          {imageRefreshing ? (
            <div className="h-full w-full bg-[var(--border-subtle)] animate-pulse" />
          ) : coverUrl ? (
            <img src={coverUrl} alt="Cover Banner" className="h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-black/10" />
          )}

          {/* Cover Action Menu Overlay */}
          <div className="absolute top-4 right-4 z-20">
            <div className="relative">
              <button
                type="button"
                onClick={() => setCoverMenuOpen(!coverMenuOpen)}
                className="flex items-center gap-2 rounded-full border border-white/30 bg-black/40 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition-all hover:bg-black/60 shadow-lg"
              >
                <i className="pi pi-camera text-sm" />
                <span className="hidden sm:inline">Edit Cover Photo</span>
              </button>

              {coverMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-2 shadow-2xl z-30 text-[var(--text-primary)] animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setCoverMenuOpen(false);
                      coverInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all hover:bg-transparent"
                  >
                    <i className="pi pi-image text-[var(--theme-primary)]" />
                    <span>Change Cover</span>
                  </button>

                  {user?.coverPhoto && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage("cover")}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-red-500 transition-all hover:bg-red-500/10"
                    >
                      <i className="pi pi-trash" />
                      <span>Remove Cover</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── LinkedIn-Style Avatar Identity Bar ──────────────────────────── */}
        <div className="relative px-6 sm:px-10 mb-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            
            {/* Avatar Container with Hover Overlay & Actions Menu */}
            <div className="-mt-16 sm:-mt-20 relative group/avatar z-10 shrink-0">
              {imageRefreshing ? (
                <div className="h-28 w-28 sm:h-36 sm:w-36 rounded-[28px] bg-[var(--border-subtle)] border-4 border-[var(--bg-base)] animate-pulse shadow-2xl" />
              ) : avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user?.name}
                  className="h-28 w-28 sm:h-36 sm:w-36 rounded-[28px] object-cover border-4 border-[var(--bg-base)] shadow-2xl shrink-0"
                />
              ) : (
                <div className="grid h-28 w-28 sm:h-36 sm:w-36 place-items-center rounded-[28px] bg-gradient-to-br from-[var(--theme-primary)] to-[var(--color-violet)] border-4 border-[var(--bg-base)] text-white font-black text-4xl sm:text-5xl shadow-2xl shrink-0">
                  {initial}
                </div>
              )}

              {/* Hover Camera Overlay */}
              <button
                type="button"
                onClick={() => setAvatarMenuOpen(!avatarMenuOpen)}
                className="absolute inset-0 flex flex-col items-center justify-center rounded-[28px] bg-black/50 text-white opacity-0 group-hover/avatar:opacity-100 transition-opacity backdrop-blur-[2px] cursor-pointer"
                title="Edit profile photo"
              >
                <i className="pi pi-camera text-2xl mb-1" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Edit</span>
              </button>

              {/* Avatar Menu Popover */}
              {avatarMenuOpen && (
                <div className="absolute left-0 mt-2 w-52 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-2 shadow-2xl z-40 text-[var(--text-primary)] animate-in fade-in zoom-in-95">
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        setViewerModal({
                          isOpen: true,
                          imageSrc: avatarUrl,
                          title: user?.name || "Profile Photo"
                        });
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all hover:bg-transparent"
                    >
                      <i className="pi pi-eye text-[var(--theme-primary)]" />
                      <span>View Full Size</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      avatarInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all hover:bg-transparent"
                  >
                    <i className="pi pi-upload text-[var(--theme-primary)]" />
                    <span>Replace Photo</span>
                  </button>

                  {user?.profilePicture && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage("avatar")}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-red-500 transition-all hover:bg-red-500/10"
                    >
                      <i className="pi pi-trash" />
                      <span>Remove Photo</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 sm:pt-4 space-y-1">
              <div className="flex items-center gap-3 justify-center sm:justify-start flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">{user?.name || "Traveler"}</h1>
                {user?.username && (
                  <span className="rounded-full bg-[var(--theme-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--theme-primary)] border border-[var(--theme-primary)]/20">
                    @{user.username}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{user?.email}</p>
              {user?.username && (
                <Link
                  to={`/user/${user.username}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--theme-primary)] hover:underline pt-1"
                >
                  <span>View Public Profile</span>
                  <i className="pi pi-external-link text-[10px]" />
                </Link>
              )}
            </div>
          </div>

          <div className="flex gap-3 justify-center pt-0 sm:pt-4">
            <Button
              label={theme === "dark" ? "Light Mode" : "Dark Mode"}
              icon={theme === "dark" ? "pi pi-sun" : "pi pi-moon"}
              outlined
              onClick={toggleTheme}
            />
            <Button label="Logout" icon="pi pi-sign-out" severity="danger" onClick={logout} />
          </div>
        </div>

        {/* Stats Strip */}
        {dataLoading ? (
          <div className="flex justify-center py-4 mb-8">
            <i className="pi pi-spin pi-spinner text-2xl text-[var(--theme-primary)]" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { label: "Total Trips", value: trips.length, icon: "pi-map" },
              { label: "Completed", value: trips.filter((t) => t.status === "completed").length, icon: "pi-check-circle" },
              { label: "Wishlist", value: wishlist.length, icon: "pi-heart" },
              { label: "Badges", value: `${unlockedCount}/${badges.length}`, icon: "pi-star" },
            ].map(({ label, value, icon }) => (
              <div key={label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-4 flex items-center gap-3 shadow-sm">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--theme-primary)]/10">
                  <i className={`pi ${icon} text-[var(--theme-primary)]`} />
                </div>
                <div>
                  <p className="text-xl font-black leading-none">{value}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-[var(--border-subtle)] mb-8">
          {[
            { key: "dna", label: "Travel DNA" },
            { key: "badges", label: `Travel Passport (${unlockedCount}/${badges.length})` },
            { key: "settings", label: "Settings & Profile" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => { setActiveTab(key); setMessage({ type: "", text: "" }); }}
              className={`pb-4 px-6 text-sm font-semibold border-b-2 transition-all ${
                activeTab === key
                  ? "border-[var(--text-primary)] text-[var(--text-primary)] font-bold"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="min-h-[400px]">

          {/* TRAVEL DNA TAB */}
          {activeTab === "dna" && (
            <div className="grid gap-6 md:grid-cols-[1fr_380px]">
              <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm md:p-8">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Your Travel DNA</h2>
                <p className="text-sm text-[var(--text-secondary)] mb-8 leading-6">
                  Computed from the tags of your wishlist destinations. Save more spots to see your profile evolve.
                </p>

                {dataLoading ? (
                  <div className="flex justify-center py-10">
                    <i className="pi pi-spin pi-spinner text-3xl text-[var(--theme-primary)]" />
                  </div>
                ) : dna.length === 0 ? (
                  <div className="text-center py-12 text-[var(--text-secondary)]">
                    <i className="pi pi-heart text-5xl mb-4 block opacity-30" />
                    <p className="text-sm font-semibold">No wishlist data yet</p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {dna.map((tag, i) => (
                      <div key={tag.name} className="space-y-1.5">
                        <div className="flex justify-between items-center text-sm font-semibold">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ background: dnaColors[i % dnaColors.length] }}
                            />
                            <span className="capitalize">{tag.name}</span>
                          </div>
                          <span className="text-[var(--text-secondary)]">{tag.percentage}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-transparent overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${tag.percentage}%`,
                              background: dnaColors[i % dnaColors.length],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* DNA Summary sidebar */}
              <div className="space-y-4">
                <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm">
                  <i className="pi pi-chart-bar text-3xl text-[var(--color-teal)] mb-4 block" />
                  <h3 className="text-xl font-bold mb-3">DNA Summary</h3>
                  {dataLoading ? (
                    <div className="h-16 flex items-center">
                      <i className="pi pi-spin pi-spinner text-[var(--theme-primary)]" />
                    </div>
                  ) : dna.length === 0 ? (
                    <p className="text-sm text-[var(--text-secondary)] leading-6">
                      Add destinations to your wishlist to get your travel DNA analysis.
                    </p>
                  ) : (
                    <p className="text-sm text-[var(--text-secondary)] leading-6">
                      You lean heavily towards{" "}
                      <strong className="text-[var(--text-primary)] capitalize">{dna[0]?.name}</strong>. Your travel palette is wonderfully unique!
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TRAVEL PASSPORT TAB */}
          {activeTab === "badges" && (
            <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm md:p-8">
              <h2 className="text-2xl font-bold tracking-tight mb-4">Travel Achievements</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border p-5 flex items-start gap-4 transition-all ${
                      badge.unlocked ? `${badge.color} shadow-sm` : "border-[var(--border-subtle)] opacity-40 grayscale"
                    }`}
                  >
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 text-xl">
                      <i className={`pi ${badge.icon}`} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm flex items-center gap-1.5">
                        {badge.name}
                        {badge.unlocked && <i className="pi pi-verified text-xs" />}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">{badge.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB (Without raw text URL inputs) */}
          {activeTab === "settings" && (
            <div className="grid gap-8 md:grid-cols-2">
              
              {/* Settings Form */}
              <form onSubmit={handleSettingsUpdate} className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm md:p-8 space-y-5">
                <h3 className="text-xl font-bold tracking-tight mb-2">Public Profile Settings</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-6 mb-4">
                  Configure your unique @username and public details visible to fellow travelers.
                </p>

                {/* Username Input with live validation */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-[var(--text-secondary)] flex justify-between">
                    <span>Unique Username (@)</span>
                    {usernameCheck.loading && (
                      <span className="text-xs text-[var(--theme-primary)] flex items-center gap-1">
                        <i className="pi pi-spin pi-spinner text-[10px]" /> Checking...
                      </span>
                    )}
                  </label>
                  <InputText
                    value={settingsForm.username}
                    onChange={(e) => setSettingsForm({ ...settingsForm, username: e.target.value.toLowerCase().trim() })}
                    placeholder="e.g. traveler_john"
                    required
                  />

                  {usernameCheck.message && (
                    <p className={`text-xs font-semibold ${usernameCheck.available ? "text-emerald-400" : "text-amber-400"}`}>
                      {usernameCheck.message}
                    </p>
                  )}

                  {usernameCheck.suggestions?.length > 0 && (
                    <div className="mt-1 p-3 rounded-xl bg-transparent border border-[var(--border-subtle)]">
                      <p className="text-xs font-bold text-[var(--text-secondary)] mb-2">Suggested Usernames:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {usernameCheck.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => setSettingsForm({ ...settingsForm, username: sug })}
                            className="rounded-lg bg-[var(--theme-primary)]/10 px-2.5 py-1 text-xs font-bold text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/20 transition-all"
                          >
                            @{sug}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <span className="text-[11px] text-[var(--text-secondary)] opacity-80">
                    Username can be changed once every 30 days. Must be 3-30 alphanumeric characters or underscores.
                  </span>
                </div>

                {/* Display Name */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-[var(--text-secondary)]">Display Name</label>
                  <InputText
                    value={settingsForm.name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                    required
                  />
                </div>

                {/* Bio */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-[var(--text-secondary)] flex justify-between">
                    <span>Short Bio</span>
                    <span className="text-xs opacity-60">{settingsForm.bio.length} / 300</span>
                  </label>
                  <InputTextarea
                    value={settingsForm.bio}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bio: e.target.value.slice(0, 300) })}
                    rows={3}
                    placeholder="Tell fellow travelers about your travel passions..."
                  />
                </div>

                {/* Location & Country */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-[var(--text-secondary)]">City / Location</label>
                    <InputText
                      value={settingsForm.location}
                      onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })}
                      placeholder="e.g. Mumbai"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-[var(--text-secondary)]">Country</label>
                    <InputText
                      value={settingsForm.country}
                      onChange={(e) => setSettingsForm({ ...settingsForm, country: e.target.value })}
                      placeholder="e.g. India"
                    />
                  </div>
                </div>

                {/* Travel Level */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-[var(--text-secondary)]">Traveler Level</label>
                  <Dropdown
                    value={settingsForm.travelLevel}
                    options={travelLevels}
                    onChange={(e) => setSettingsForm({ ...settingsForm, travelLevel: e.value })}
                  />
                </div>

                {/* Social Links */}
                <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Social Handles</label>
                  <div className="grid gap-3">
                    <div className="relative flex items-center">
                      <i className="pi pi-instagram absolute left-4 text-[var(--text-secondary)] text-base z-10 pointer-events-none" />
                      <InputText
                        value={settingsForm.instagram}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagram: e.target.value })}
                        placeholder="Instagram URL"
                        className="!pl-12"
                        style={{ paddingLeft: "46px" }}
                      />
                    </div>
                    <div className="relative flex items-center">
                      <i className="pi pi-twitter absolute left-4 text-[var(--text-secondary)] text-base z-10 pointer-events-none" />
                      <InputText
                        value={settingsForm.twitter}
                        onChange={(e) => setSettingsForm({ ...settingsForm, twitter: e.target.value })}
                        placeholder="Twitter / X URL"
                        className="!pl-12"
                        style={{ paddingLeft: "46px" }}
                      />
                    </div>
                    <div className="relative flex items-center">
                      <i className="pi pi-globe absolute left-4 text-[var(--text-secondary)] text-base z-10 pointer-events-none" />
                      <InputText
                        value={settingsForm.website}
                        onChange={(e) => setSettingsForm({ ...settingsForm, website: e.target.value })}
                        placeholder="Personal Website URL"
                        className="!pl-12"
                        style={{ paddingLeft: "46px" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Public Profile Visibility Switch */}
                <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Public Profile Visibility</p>
                    <p className="text-xs text-[var(--text-secondary)]">Allow other travelers to search and view your public profile.</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsForm.isProfilePublic}
                    onClick={() => setSettingsForm((prev) => ({ ...prev, isProfilePublic: !prev.isProfilePublic }))}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)] ${
                      settingsForm.isProfilePublic ? "bg-[var(--theme-primary)]" : "bg-gray-300 dark:bg-gray-700"
                    }`}
                  >
                    <span className="sr-only">Toggle public profile visibility</span>
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        settingsForm.isProfilePublic ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <Button
                  type="submit"
                  label={saving ? "Saving…" : "Save Profile Settings"}
                  icon="pi pi-check"
                  loading={saving}
                  disabled={saving || (usernameCheck.available === false && settingsForm.username !== user?.username)}
                  className="w-full justify-center font-bold"
                />
              </form>

              {/* Password & Security */}
              <div className="space-y-8">
                <form onSubmit={handlePasswordUpdate} className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 shadow-sm md:p-8 space-y-5">
                  <h3 className="text-xl font-bold tracking-tight mb-2">Change Password</h3>
                  <p className="text-sm text-[var(--text-secondary)] mb-4">
                    Choose a strong password of at least 6 characters.
                  </p>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-[var(--text-secondary)]">Current Password</label>
                    <InputText
                      type="password"
                      value={passwordForm.oldPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-[var(--text-secondary)]">New Password</label>
                    <InputText
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-[var(--text-secondary)]">Confirm New Password</label>
                    <InputText
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    label={saving ? "Updating…" : "Change Password"}
                    icon="pi pi-lock"
                    loading={saving}
                    disabled={saving}
                    severity="warning"
                    className="w-full justify-center font-bold"
                  />
                </form>

                <div className="rounded-[28px] border border-red-400/30 bg-red-500/5 p-6 md:p-8">
                  <h3 className="text-lg font-bold text-red-500 mb-1">Session</h3>
                  <p className="text-xs text-[var(--text-secondary)] mb-4">Sign out of your account on this device.</p>
                  <Button
                    label="Sign Out"
                    icon="pi pi-sign-out"
                    severity="danger"
                    outlined
                    onClick={logout}
                  />
                </div>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* Interactive Crop & Adjust Modal */}
      <ImageCropModal
        isOpen={cropModal.isOpen}
        imageSrc={cropModal.imageSrc}
        type={cropModal.type}
        onCancel={() => setCropModal({ isOpen: false, imageSrc: null, type: "avatar" })}
        onSave={handleCropSave}
      />

      {/* Full Size Image Lightbox Modal */}
      <ImageViewerModal
        isOpen={viewerModal.isOpen}
        imageSrc={viewerModal.imageSrc}
        title={viewerModal.title}
        onClose={() => setViewerModal({ isOpen: false, imageSrc: null, title: "Full Size View" })}
      />

    </section>
  );
}
