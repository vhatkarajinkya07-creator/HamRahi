import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Compass, AlertCircle } from "lucide-react";
import { useTravelNews } from "../../hooks/useTravelNews";
import NewsCard from "./NewsCard";
import NewsModal from "./NewsModal";
import NewsSkeleton from "./NewsSkeleton";
import "./TravelPulse.css";

const CATEGORIES = [
  { id: "all", label: "All Updates" },
  { id: "safety", label: "Safety & Weather" },
  { id: "transport", label: "Transit" },
  { id: "visa", label: "Visa & Entry" },
  { id: "tourism", label: "Tourism" }
];

const SCOPES = [
  { id: "all", label: "All Regions" },
  { id: "india", label: "India 🇮🇳" }
];

export default function TravelPulse() {
  const {
    articles,
    loading,
    error,
    category,
    setCategory,
    scope,
    setScope,
    refetch
  } = useTravelNews("all", "all");

  const [selectedArticle, setSelectedArticle] = useState(null);
  const carouselRef = useRef(null);

  const handleScroll = (direction) => {
    if (carouselRef.current) {
      const scrollAmount = direction === "left" ? -380 : 380;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const validArticles = articles.filter(
    (article) => article.image && typeof article.image === 'string' && article.image.trim() !== "" && !article.image.includes('/assets/travel-placeholders/')
  );

  return (
    <section className="tp-section" id="travel-pulse" aria-label="Travel Pulse News & Disruptions">
      <div className="tp-container">
        
        {/* Header Row */}
        <div className="tp-header-row">
          <div>
            <div className="tp-eyebrow">
              <span className="w-2 h-2 rounded-full bg-coral animate-ping" />
              <span>Real-Time Travel Intelligence</span>
            </div>
            <h2 className="tp-title">Travel Pulse</h2>
            <p className="tp-subtitle">
              Live updates, weather disruptions, visa changes, and safety alerts curated exclusively for smart travelers.
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="tp-nav-controls hidden sm:flex">
            <button
              onClick={() => handleScroll("left")}
              className="tp-nav-btn"
              aria-label="Scroll news left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleScroll("right")}
              className="tp-nav-btn"
              aria-label="Scroll news right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scope & Category Filters */}
        <div className="tp-filter-group">
          <div className="tp-scope-tabs">
            {SCOPES.map((sc) => (
              <button
                key={sc.id}
                onClick={() => setScope(sc.id)}
                className={`tp-scope-btn ${scope === sc.id ? "active" : ""}`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="tp-category-pills">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`tp-pill-btn ${category === cat.id ? "active" : ""}`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && <NewsSkeleton count={3} />}

        {/* Error Fallback */}
        {!loading && error && (
          <div className="tp-error-box">
            <AlertCircle className="w-10 h-10 text-coral mb-2" />
            <h3 className="font-semibold text-lg text-(--text-primary) mb-1">
              Unable to load travel updates
            </h3>
            <p className="text-sm text-(--text-secondary) mb-3">
              {error}
            </p>
            <button onClick={refetch} className="tp-error-btn flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Swipable Carousel Track */}
        {!loading && !error && validArticles.length > 0 && (
          <div className="tp-carousel-wrapper" ref={carouselRef}>
            <div className="tp-carousel-track">
              {validArticles.map((article) => (
                <NewsCard
                  key={article.id}
                  article={article}
                  onClick={(item) => setSelectedArticle(item)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && validArticles.length === 0 && (
          <div className="tp-error-box">
            <Compass className="w-10 h-10 text-(--text-secondary) mb-2" />
            <h3 className="font-semibold text-lg text-(--text-primary) mb-1">
              No articles found for this filter
            </h3>
            <p className="text-sm text-(--text-secondary)">
              Try selecting a different region or category filter.
            </p>
          </div>
        )}
      </div>

      {/* Interactive Article Preview Modal */}
      {selectedArticle && (
        <NewsModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
        />
      )}
    </section>
  );
}
