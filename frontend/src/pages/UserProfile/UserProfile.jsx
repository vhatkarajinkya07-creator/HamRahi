import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";
import { Button } from "primereact/button";

export default function UserProfile() {
  const { username } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error404, setError404] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    async function fetchPublicProfile() {
      setLoading(true);
      setError404(false);
      try {
        const { data: res } = await api.get(`/users/${username}`);
        setData(res);
      } catch (err) {
        console.error("Failed to fetch public profile:", err);
        if (err.response?.status === 404) {
          setError404(true);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchPublicProfile();
  }, [username]);

  // Loading State
  if (loading) {
    return (
      <section className="min-h-screen bg-transparent px-5 pt-[140px] pb-20 flex justify-center items-center">
        <div className="text-center space-y-4">
          <i className="pi pi-spin pi-spinner text-4xl text-[var(--theme-primary)]" />
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            Loading traveler profile @{username}...
          </p>
        </div>
      </section>
    );
  }

  // Clean 404 State: Traveler Not Found
  if (error404 || !data || !data.user) {
    return (
      <section className="min-h-screen bg-transparent text-[var(--text-primary)] px-5 pt-[140px] pb-20 flex items-center justify-center transition-colors duration-300">
        <div className="mx-auto max-w-md text-center rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-10 shadow-xl">
          <div className="grid h-20 w-20 mx-auto place-items-center rounded-full bg-red-500/10 text-red-500 mb-6">
            <i className="pi pi-user-minus text-4xl" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight mb-3">
            Traveler Not Found
          </h1>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-8">
            The profile for <strong className="text-[var(--text-primary)]">@{username}</strong> does not exist or has been set to private by the user.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/travelers">
              <Button
                label="Explore Travelers"
                icon="pi pi-users"
                className="w-full font-bold"
              />
            </Link>
            <Link to="/">
              <Button
                label="Return Home"
                icon="pi pi-home"
                outlined
                className="w-full font-bold"
              />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const { user, stats, badges, recentTrips, gallery, recentReviews } = data;
  const initial = (user.name || user.username || "T").charAt(0).toUpperCase();
  const joinedYear = user.joinedDate ? new Date(user.joinedDate).getFullYear() : null;

  return (
    <section className="min-h-screen bg-transparent text-[var(--text-primary)] px-5 pb-20 pt-[110px] transition-colors duration-300">
      <div className="mx-auto max-w-[1120px]">
        
        {/* Cover Photo Header */}
        <div className="relative h-[220px] sm:h-[280px] w-full rounded-[32px] overflow-hidden bg-gradient-to-r from-[var(--theme-primary)] via-[var(--color-violet)] to-[var(--color-sky)] shadow-lg">
          {user.coverPhoto && (
            <img
              src={user.coverPhoto}
              alt="Cover"
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-black/20" />
        </div>

        {/* Profile Identity Bar */}
        <div className="relative px-6 sm:px-10 mb-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Avatar */}
            {user.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                className="-mt-16 sm:-mt-20 h-28 w-28 sm:h-36 sm:w-36 rounded-[28px] object-cover border-4 border-[var(--bg-base)] shadow-2xl shrink-0 z-10"
              />
            ) : (
              <div className="-mt-16 sm:-mt-20 grid h-28 w-28 sm:h-36 sm:w-36 place-items-center rounded-[28px] bg-gradient-to-br from-[var(--theme-primary)] to-[var(--color-violet)] border-4 border-[var(--bg-base)] text-white font-black text-4xl sm:text-5xl shadow-2xl shrink-0 z-10">
                {initial}
              </div>
            )}

            <div className="pt-2 sm:pt-4 space-y-1">
              <div className="flex items-center gap-3 justify-center sm:justify-start flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {user.name}
                </h1>
                <span className="rounded-full bg-[var(--theme-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--theme-primary)] border border-[var(--theme-primary)]/20">
                  {user.travelLevel || "Explorer"}
                </span>
              </div>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                @{user.username}
              </p>
              {(user.location || user.country) && (
                <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 justify-center sm:justify-start pt-1">
                  <i className="pi pi-map-marker text-[var(--color-coral)]" />
                  {[user.location, user.country].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>

          {/* Social Links & Member Badge */}
          <div className="flex items-center gap-3 justify-center pt-0 sm:pt-4">
            {user.socialLinks?.instagram && (
              <a
                href={user.socialLinks.instagram}
                target="_blank"
                rel="noreferrer"
                className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all"
                title="Instagram"
              >
                <i className="pi pi-instagram text-base" />
              </a>
            )}
            {user.socialLinks?.twitter && (
              <a
                href={user.socialLinks.twitter}
                target="_blank"
                rel="noreferrer"
                className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all"
                title="Twitter"
              >
                <i className="pi pi-twitter text-base" />
              </a>
            )}
            {user.socialLinks?.website && (
              <a
                href={user.socialLinks.website}
                target="_blank"
                rel="noreferrer"
                className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all"
                title="Website"
              >
                <i className="pi pi-globe text-base" />
              </a>
            )}
            {joinedYear && (
              <span className="text-xs font-semibold text-[var(--text-secondary)] border-l border-[var(--border-subtle)] pl-3">
                Member since {joinedYear}
              </span>
            )}
          </div>
        </div>

        {/* Explorer Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {[
            { label: "Completed Trips", value: stats.completedTrips, icon: "pi-check-circle", color: "text-emerald-400" },
            { label: "Countries Visited", value: stats.countriesVisited, icon: "pi-globe", color: "text-sky-400" },
            { label: "Destination Reviews", value: `${stats.reviewsCount} (${stats.averageRating}★)`, icon: "pi-star", color: "text-amber-400" },
            { label: "Badges Unlocked", value: `${stats.badgesUnlocked}/${stats.totalBadges}`, icon: "pi-verified", color: "text-purple-400" },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-4 flex items-center gap-3 shadow-sm"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-transparent">
                <i className={`pi ${s.icon} ${s.color} text-lg`} />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-black leading-none truncate">{s.value}</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Profile Tabs */}
        <div className="flex border-b border-[var(--border-subtle)] mb-8 overflow-x-auto scrollbar-none">
          {[
            { key: "overview", label: "Overview" },
            { key: "trips", label: `Public Trips (${recentTrips.length})` },
            { key: "badges", label: `Travel Badges (${stats.badgesUnlocked})` },
            { key: "gallery", label: `Photo Gallery (${gallery.length})` },
            { key: "reviews", label: `Reviews (${recentReviews.length})` },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`pb-4 px-6 text-sm font-semibold border-b-2 shrink-0 transition-all ${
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
        <div className="min-h-[360px]">

          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2 rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-xl font-bold tracking-tight mb-4">About Traveler</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                  {user.bio || "This traveler hasn't added a bio yet, but they are actively building their travel journey on HUMRAHI!"}
                </p>

                {user.languages && user.languages.length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase font-bold tracking-wider text-[var(--text-secondary)] mb-2">
                      Languages Spoken
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {user.languages.map((lang) => (
                        <span
                          key={lang}
                          className="rounded-full bg-transparent border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 sm:p-8 shadow-sm space-y-4">
                <h3 className="text-lg font-bold tracking-tight border-b border-[var(--border-subtle)] pb-3">
                  Explorer Snapshot
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-secondary)]">Traveler Level</span>
                    <span className="font-bold text-[var(--theme-primary)]">{user.travelLevel}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-secondary)]">Total Trips</span>
                    <span className="font-bold">{stats.totalTrips}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-secondary)]">Completed</span>
                    <span className="font-bold">{stats.completedTrips}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-secondary)]">Countries Visited</span>
                    <span className="font-bold">{stats.countriesVisited}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-secondary)]">Reviews Written</span>
                    <span className="font-bold">{stats.reviewsCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PUBLIC TRIPS TAB */}
          {activeTab === "trips" && (
            <div>
              {recentTrips.length === 0 ? (
                <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-12 text-center">
                  <i className="pi pi-map text-5xl text-[var(--text-secondary)] opacity-40 mb-3 block" />
                  <p className="text-sm font-semibold text-[var(--text-secondary)]">No public trips logged yet</p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {recentTrips.map((trip, idx) => (
                    <div
                      key={idx}
                      className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      {trip.heroImage ? (
                        <img
                          src={trip.heroImage}
                          alt={trip.name}
                          className="h-44 w-full object-cover"
                        />
                      ) : (
                        <div className="h-44 w-full bg-gradient-to-br from-[var(--theme-primary)] to-[var(--color-sky)] flex items-center justify-center text-white">
                          <i className="pi pi-map text-4xl opacity-50" />
                        </div>
                      )}

                      <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] uppercase font-bold tracking-wider text-[var(--theme-primary)]">
                              {trip.country || trip.destination}
                            </span>
                            <span className="rounded-full bg-transparent px-2.5 py-0.5 text-[10px] font-extrabold capitalize text-[var(--text-secondary)]">
                              {trip.status}
                            </span>
                          </div>
                          <h4 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                            {trip.name}
                          </h4>
                        </div>

                        <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-2 border-t border-[var(--border-subtle)]">
                          <p className="flex items-center gap-1.5">
                            <i className="pi pi-calendar text-[11px]" />
                            {trip.startDate} - {trip.endDate} ({trip.daysCount} days)
                          </p>
                          <p className="flex items-center gap-1.5">
                            <i className="pi pi-users text-[11px]" />
                            Style: {trip.travelStyle} • Budget: {trip.budget}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TRAVEL BADGES TAB */}
          {activeTab === "badges" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-5 flex items-start gap-4 transition-all ${
                    badge.unlocked
                      ? `${badge.color} shadow-sm`
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl/40 opacity-40 grayscale"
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
                    <span className="inline-block mt-2 text-[10px] uppercase font-bold tracking-wider opacity-75">
                      {badge.unlocked ? "✓ Unlocked" : `Progress: ${badge.progress}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PHOTO GALLERY TAB */}
          {activeTab === "gallery" && (
            <div>
              {gallery.length === 0 ? (
                <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-12 text-center">
                  <i className="pi pi-images text-5xl text-[var(--text-secondary)] opacity-40 mb-3 block" />
                  <p className="text-sm font-semibold text-[var(--text-secondary)]">No public trip photos shared yet</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {gallery.map((photo, i) => (
                    <div
                      key={i}
                      className="group relative h-56 rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-sm bg-[var(--bg-surface)]/60 backdrop-blur-xl"
                    >
                      <img
                        src={photo.url}
                        alt={photo.tripName}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4 flex flex-col justify-end text-white">
                        <p className="text-xs font-bold truncate">{photo.tripName}</p>
                        <p className="text-[10px] text-white/80 line-clamp-2">{photo.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === "reviews" && (
            <div>
              {recentReviews.length === 0 ? (
                <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-12 text-center">
                  <i className="pi pi-star text-5xl text-[var(--text-secondary)] opacity-40 mb-3 block" />
                  <p className="text-sm font-semibold text-[var(--text-secondary)]">No destination reviews written yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentReviews.map((rev, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-5 flex flex-col sm:flex-row gap-4 items-start shadow-sm"
                    >
                      {rev.heroImage && (
                        <img
                          src={rev.heroImage}
                          alt={rev.destinationName}
                          className="h-20 w-28 rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-base text-[var(--text-primary)]">
                            {rev.destinationName}
                          </h4>
                          <div className="flex items-center gap-1 text-amber-400 font-bold text-sm">
                            <i className="pi pi-star-fill text-xs" />
                            <span>{rev.rating} / 5</span>
                          </div>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
