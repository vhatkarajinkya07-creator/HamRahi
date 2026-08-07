import React from "react";

export default function NewsSkeleton({ count = 3 }) {
  return (
    <div className="tp-skeleton-container" aria-label="Loading travel news">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="tp-skeleton-card animate-pulse">
          <div className="tp-skeleton-image" />
          <div className="tp-skeleton-content">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-5 w-20 bg-(--border-subtle) rounded-full" />
              <div className="h-5 w-16 bg-(--border-subtle) rounded-full" />
            </div>
            <div className="h-6 w-full bg-(--border-subtle) rounded mb-2" />
            <div className="h-6 w-3/4 bg-(--border-subtle) rounded mb-4" />
            <div className="h-4 w-full bg-(--border-subtle) rounded mb-1.5" />
            <div className="h-4 w-4/5 bg-(--border-subtle) rounded mb-6" />
            <div className="flex items-center justify-between pt-3 border-t border-(--border-subtle)">
              <div className="h-4 w-24 bg-(--border-subtle) rounded" />
              <div className="h-4 w-16 bg-(--border-subtle) rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
