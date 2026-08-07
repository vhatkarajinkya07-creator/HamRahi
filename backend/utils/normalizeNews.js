const config = require('../config/news.config');
const categorizeNews = require('./categorizeNews');
const calculateImpact = require('./calculateImpact');

/**
 * Normalize News Utility
 * Strips HTML, extracts location, calculates relative time, assigns categories,
 * impact score, and maps local image placeholders.
 */

function stripHtml(html = '') {
  return html.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractLocation(title = '', description = '', domain = '') {
  const text = `${title} ${description}`.toLowerCase();

  // 1. Direct match in locationMap
  for (const loc of config.locationMap) {
    for (const keyword of loc.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return { name: loc.name, scope: loc.scope };
      }
    }
  }

  // 2. Generic India indicator regex
  const indiaRegex = /\b(india|indian|delhi|mumbai|bengaluru|bangalore|goa|kerala|assam|ladakh|vande bharat|irctc|railways|rupee|inr)\b/i;
  if (indiaRegex.test(text) || domain.includes('.in') || domain.includes('indiatimes') || domain.includes('thehindu') || domain.includes('indianexpress')) {
    return { name: 'India', scope: 'india' };
  }

  // 3. Generic International indicator regex
  const intlRegex = /\b(japan|tokyo|bali|thailand|bangkok|france|paris|switzerland|uk|london|dubai|singapore|vietnam|maldives|italy|usa|europe|global|international)\b/i;
  if (intlRegex.test(text)) {
    const matched = text.match(intlRegex);
    const locName = matched ? matched[0].charAt(0).toUpperCase() + matched[0].slice(1) : 'Global';
    return { name: locName, scope: 'international' };
  }

  return { name: 'Global', scope: 'international' };
}

function getRelativeTime(publishedAtStr) {
  try {
    const published = new Date(publishedAtStr);
    const diffMs = Date.now() - published.getTime();
    if (isNaN(diffMs)) return 'Recently';

    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return 'Recently';
  }
}

function checkIfBreaking(publishedAtStr) {
  try {
    const published = new Date(publishedAtStr);
    const diffMs = Date.now() - published.getTime();
    return !isNaN(diffMs) && diffMs >= 0 && diffMs < 6 * 60 * 60 * 1000; // < 6 hours
  } catch {
    return false;
  }
}

function normalizeNews(article) {
  const cleanTitle = stripHtml(article.title || '');
  const cleanDesc = stripHtml(article.description || article.content || cleanTitle);
  const domain = article.source?.domain || 'news.com';

  const category = article.category || categorizeNews(cleanTitle, cleanDesc);
  const impact = calculateImpact(cleanTitle, cleanDesc);
  const locationInfo = extractLocation(cleanTitle, cleanDesc, domain);
  const affectedLocation = article.affectedLocation || locationInfo.name;
  const scope = article.scope || locationInfo.scope;
  const publishedAt = article.publishedAt || new Date().toISOString();
  const relativeTime = getRelativeTime(publishedAt);
  const isBreaking = checkIfBreaking(publishedAt);

  // Local asset placeholder path if missing image
  const fallbackImage = `/assets/travel-placeholders/${category}.svg`;
  const image = (article.image && typeof article.image === 'string' && article.image.startsWith('http'))
    ? article.image
    : fallbackImage;

  const sourceName = article.source?.name || 'Travel News';

  return {
    id: article.id || article.url || `news-${Math.random().toString(36).substring(2, 9)}`,
    title: cleanTitle,
    description: cleanDesc,
    category,
    impact,
    scope,
    isBreaking,
    affectedLocation: affectedLocation || 'Global',
    publishedAt,
    relativeTime,
    url: article.url || '#',
    image,
    source: {
      name: sourceName,
      domain
    }
  };
}

module.exports = normalizeNews;
