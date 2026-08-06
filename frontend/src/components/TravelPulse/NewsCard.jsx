import React, { useState } from "react";
import { MapPin, Clock, Flame, ArrowRight, AlertTriangle } from "lucide-react";
import CategoryBadge from "./CategoryBadge";

// Import local source SVG assets
import bbcSvg from "../../assets/news-sources/bbc.svg";
import reutersSvg from "../../assets/news-sources/reuters.svg";
import cnnSvg from "../../assets/news-sources/cnn.svg";
import thehinduSvg from "../../assets/news-sources/thehindu.svg";
import indianexpressSvg from "../../assets/news-sources/indianexpress.svg";
import timesofindiaSvg from "../../assets/news-sources/timesofindia.svg";
import guardianSvg from "../../assets/news-sources/guardian.svg";
import defaultSvg from "../../assets/news-sources/default.svg";

const SOURCE_ICONS = {
  "bbc.com": bbcSvg,
  "reuters.com": reutersSvg,
  "cnn.com": cnnSvg,
  "thehindu.com": thehinduSvg,
  "indianexpress.com": indianexpressSvg,
  "timesofindia.indiatimes.com": timesofindiaSvg,
  "timesofindia.com": timesofindiaSvg,
  "theguardian.com": guardianSvg
};

export default function NewsCard({ article, onClick }) {
  const [imgSrc, setImgSrc] = useState(article.image);
  const domainKey = (article.source?.domain || "").toLowerCase();
  const [sourceLogo, setSourceLogo] = useState(SOURCE_ICONS[domainKey] || defaultSvg);

  const [hasError, setHasError] = useState(false);

  const handleImageError = () => {
    setHasError(true);
  };

  if (hasError) return null;

  const getImpactBadgeClass = (level) => {
    switch (level) {
      case "HIGH":
        return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      case "MODERATE":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      default:
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    }
  };

  return (
    <article 
      className="tp-news-card group cursor-pointer"
      onClick={() => onClick(article)}
    >
      {/* Top Media Image */}
      <div className="tp-card-image-container">
        <img
          src={imgSrc}
          alt={article.title}
          onError={handleImageError}
          className="tp-card-image group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        
        <div className="tp-card-badges-top">
          <CategoryBadge category={article.category} />
          {article.isBreaking && (
            <span className="tp-chip-breaking">
              <Flame className="w-3 h-3" />
              <span>BREAKING</span>
            </span>
          )}
        </div>
      </div>

      {/* Card Content Body */}
      <div className="tp-card-body">
        {/* Meta Chips Row */}
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {article.affectedLocation && (
            <span className="tp-chip-location">
              <MapPin className="w-3 h-3" />
              <span>{article.affectedLocation}</span>
            </span>
          )}

          {article.impact && (
            <span className={`tp-chip-impact ${getImpactBadgeClass(article.impact.level)}`}>
              <AlertTriangle className="w-3 h-3" />
              <span>{article.impact.label}</span>
            </span>
          )}
        </div>

        {/* Headline */}
        <h3 className="tp-card-title line-clamp-2 group-hover:text-coral transition-colors">
          {article.title}
        </h3>

        {/* Truncated Description */}
        <p className="tp-card-description line-clamp-2">
          {article.description}
        </p>

        {/* Footer */}
        <div className="tp-card-footer">
          <div className="flex items-center gap-2">
            <img
              src={sourceLogo}
              alt={article.source?.name}
              className="w-4 h-4 rounded-full object-cover border border-(--border-subtle)"
              onError={() => setSourceLogo(defaultSvg)}
            />
            <span className="tp-card-source">{article.source?.name}</span>
            <span className="text-(--text-secondary) opacity-40">•</span>
            <span className="tp-card-time">{article.relativeTime}</span>
          </div>

          <span className="tp-card-action group-hover:translate-x-1 transition-transform">
            <span>Read →</span>
          </span>
        </div>
      </div>
    </article>
  );
}
