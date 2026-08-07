import { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import UserCard from "../../components/UserCard/UserCard";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";

export default function Travelers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("All");

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchTravelers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/users/search", {
        params: {
          q: debouncedQuery,
          page,
          limit: 12
        }
      });

      let results = data.users || [];
      if (selectedLevel !== "All") {
        results = results.filter((u) => u.travelLevel === selectedLevel);
      }

      setUsers(results);
      setTotalPages(data.pagination?.pages || 1);
      setTotalCount(data.pagination?.total || 0);
    } catch (err) {
      console.error("Failed to fetch travelers:", err);
      setError("Could not load travelers. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, page, selectedLevel]);

  useEffect(() => {
    fetchTravelers();
  }, [fetchTravelers]);

  const travelLevels = ["All", "Explorer", "Globetrotter", "Nomad", "Voyager", "Trailblazer"];

  return (
    <section className="min-h-screen bg-transparent text-[var(--text-primary)] px-5 pb-20 pt-[120px] transition-colors duration-300">
      <div className="mx-auto max-w-[1280px]">
        
        {/* Header Hero Section */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block rounded-full bg-[var(--theme-primary)]/10 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[var(--theme-primary)] mb-3">
            HUMRAHI Traveler Community
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-4">
            Discover Fellow Travelers
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            Search for travel companions, view public travel statistics, badges, public itineraries, and inspirational travel photos.
          </p>
        </div>

        {/* Search Bar & Filters */}
        <div className="max-w-3xl mx-auto mb-10 space-y-5">
          <div className="relative flex items-center">
            <i className="pi pi-search absolute left-5 text-lg text-[var(--text-secondary)] pointer-events-none" />
            <InputText
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search travelers by name, @username, country, or city..."
              className="w-full pl-12 pr-10 py-4 text-base rounded-2xl border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl text-[var(--text-primary)] shadow-sm focus:border-[var(--theme-primary)]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1"
              >
                <i className="pi pi-times text-sm" />
              </button>
            )}
          </div>

          {/* Level Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-center">
            {travelLevels.map((level) => (
              <button
                key={level}
                onClick={() => {
                  setSelectedLevel(level);
                  setPage(1);
                }}
                className={`shrink-0 px-4 py-2 text-xs font-bold rounded-full transition-all duration-200 ${
                  selectedLevel === level
                    ? "bg-[var(--text-primary)] text-[var(--bg-base)] shadow-sm"
                    : "bg-[var(--bg-surface)]/60 backdrop-blur-xl text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold tracking-tight">
            {debouncedQuery ? `Search Results for "${debouncedQuery}"` : "All Travelers"}
          </h2>
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            {loading ? "Searching..." : `${totalCount} traveler${totalCount === 1 ? "" : "s"} found`}
          </span>
        </div>

        {/* Loading Skeleton State */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-[220px] rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-6 animate-pulse flex flex-col justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-[var(--border-subtle)] shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-1/2 bg-[var(--border-subtle)] rounded" />
                    <div className="h-3 w-1/3 bg-[var(--border-subtle)] rounded" />
                  </div>
                </div>
                <div className="h-10 w-full bg-[var(--border-subtle)] rounded-xl" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[28px] border border-red-400/30 bg-red-500/5 p-10 text-center max-w-md mx-auto my-12">
            <i className="pi pi-exclamation-triangle text-4xl text-red-500 mb-3 block" />
            <p className="text-sm font-semibold text-[var(--text-primary)] mb-4">{error}</p>
            <Button label="Try Again" icon="pi pi-refresh" outlined onClick={fetchTravelers} />
          </div>
        ) : users.length === 0 ? (
          /* Empty State */
          <div className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-12 text-center max-w-md mx-auto my-12">
            <i className="pi pi-users text-5xl text-[var(--text-secondary)] opacity-40 mb-4 block" />
            <h3 className="text-lg font-bold mb-2">No Travelers Found</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
              {debouncedQuery
                ? `We couldn't find any travelers matching "${debouncedQuery}". Try checking for typos or searching by country.`
                : "No registered public travelers available at the moment."}
            </p>
            {debouncedQuery && (
              <Button
                label="Clear Search"
                icon="pi pi-times"
                outlined
                onClick={() => setSearchTerm("")}
              />
            )}
          </div>
        ) : (
          /* Traveler Cards Grid */
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <UserCard key={user.username} user={user} />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-12">
            <Button
              label="Previous"
              icon="pi pi-chevron-left"
              outlined
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            />
            <span className="text-xs font-bold text-[var(--text-secondary)]">
              Page {page} of {totalPages}
            </span>
            <Button
              label="Next"
              icon="pi pi-chevron-right"
              iconPos="right"
              outlined
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            />
          </div>
        )}

      </div>
    </section>
  );
}
