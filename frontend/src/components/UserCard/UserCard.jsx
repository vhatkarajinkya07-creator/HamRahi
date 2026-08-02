import { Link } from "react-router-dom";

export default function UserCard({ user }) {
  if (!user) return null;

  const initial = (user.name || user.username || "T").charAt(0).toUpperCase();

  return (
    <div className="group relative flex flex-col justify-between rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-[var(--theme-primary)]/40">
      
      {/* Top Profile Header */}
      <div>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3.5">
            {user.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name || user.username}
                className="h-14 w-14 rounded-2xl object-cover border border-[var(--border-subtle)] shadow-sm"
              />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[var(--theme-primary)] to-[var(--color-violet)] text-white shadow-sm font-black text-xl">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)] truncate group-hover:text-[var(--theme-primary)] transition-colors">
                {user.name || "Traveler"}
              </h3>
              <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                @{user.username}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full bg-[var(--theme-primary)]/10 px-3 py-1 text-[11px] font-bold text-[var(--theme-primary)]">
            {user.travelLevel || "Explorer"}
          </span>
        </div>

        {/* Location & Country */}
        {(user.location || user.country) && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mb-3">
            <i className="pi pi-map-marker text-[var(--color-coral)]" />
            <span className="truncate">
              {[user.location, user.country].filter(Boolean).join(", ")}
            </span>
          </div>
        )}

        {/* Bio */}
        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-5 mb-5 opacity-90">
          {user.bio || "No bio added yet. Exploring the world one step at a time!"}
        </p>
      </div>

      {/* Footer Stats & Action */}
      <div className="border-t border-[var(--border-subtle)] pt-4 mt-auto flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs font-semibold text-[var(--text-secondary)]">
          <span className="flex items-center gap-1">
            <i className="pi pi-map text-[var(--theme-primary)]" />
            {user.tripsCount || 0} Trips
          </span>
          <span className="flex items-center gap-1">
            <i className="pi pi-star text-amber-400" />
            {user.badgesCount || 0} Badges
          </span>
        </div>

        <Link
          to={`/user/${user.username}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-[var(--text-primary)] hover:text-[var(--bg-base)] active:scale-95 shadow-sm"
        >
          <span>View Profile</span>
          <i className="pi pi-arrow-right text-[10px]" />
        </Link>
      </div>
    </div>
  );
}
