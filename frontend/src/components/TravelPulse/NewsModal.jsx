import React, { useEffect, useState } from "react";
import { X, MapPin, ExternalLink, Clock, Flame, AlertTriangle } from "lucide-react";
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

export default function NewsModal({ article, onClose }) {
  const [imgSrc, setImgSrc] = useState(article?.image);
  const [sourceLogo, setSourceLogo] = useState(defaultSvg);

  useEffect(() => {
    if (article?.image) {
      setImgSrc(article.image);
    }
  }, [article]);

  useEffect(() => {
    if (article?.source?.domain) {
      const domainKey = article.source.domain.toLowerCase();
      const matchedLogo = SOURCE_ICONS[domainKey] || defaultSvg;
      setSourceLogo(matchedLogo);
    }
  }, [article]);

  // Lock background scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  if (!article) return null;

  const handleImageError = () => {
    setImgSrc(`/assets/travel-placeholders/${article.category || "tourism"}.svg`);
  };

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
    <div className="tp-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="tp-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header Controls */}
        <div className="tp-modal-header">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={article.category} />
            
            {article.affectedLocation && (
              <span className="tp-chip-location">
                <MapPin className="w-3.5 h-3.5" />
                <span>{article.affectedLocation}</span>
              </span>
            )}

            {article.impact && (
              <span className={`tp-chip-impact ${getImpactBadgeClass(article.impact.level)}`}>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{article.impact.label}</span>
              </span>
            )}

            {article.isBreaking && (
              <span className="tp-chip-breaking">
                <Flame className="w-3.5 h-3.5" />
                <span>BREAKING</span>
              </span>
            )}
          </div>

          <button 
            className="tp-modal-close-btn" 
            onClick={onClose}
            aria-label="Close article preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Article Image Banner */}
        <div className="tp-modal-image-wrapper">
          <img
            src={imgSrc}
            alt={article.title}
            onError={handleImageError}
            className="tp-modal-image"
          />
        </div>

        {/* Article Content Body */}
        <div className="tp-modal-body">
          <h2 className="tp-modal-title">{article.title}</h2>

          <div className="tp-modal-meta">
            <div className="flex items-center gap-2">
              <img 
                src={sourceLogo} 
                alt={article.source?.name}
                className="w-5 h-5 rounded-full object-cover border border-(--border-subtle)"
                onError={() => setSourceLogo(defaultSvg)}
              />
              <span className="font-semibold text-(--text-primary)">
                {article.source?.name}
              </span>
            </div>
            
            <div className="flex items-center gap-1.5 text-xs text-(--text-secondary)">
              <Clock className="w-3.5 h-3.5" />
              <span>{article.relativeTime}</span>
            </div>
          </div>

          <div className="tp-modal-description">
            <p>{article.description}</p>
          </div>

          {/* Action Footer */}
          <div className="tp-modal-footer">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="tp-modal-external-btn"
            >
              <span>Read full article on {article.source?.name || "original publisher"}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
