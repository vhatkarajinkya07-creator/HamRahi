const config = require('../config/news.config');

/**
 * Clean & normalize string for canonical comparison.
 */
function cleanString(str = '') {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

/**
 * Clean & normalize URL for canonical comparison.
 */
function cleanUrl(urlStr = '') {
  try {
    if (!urlStr || urlStr === '#') return '';
    const url = new URL(urlStr);
    return `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}`.toLowerCase();
  } catch {
    return urlStr.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
}

/**
 * Filter Travel News Utility
 * 1. Rejects articles containing non-travel topics (politics, elections, finance, sports, gossip, unrelated crime).
 * 2. Ensures article matches travel keywords.
 * 3. Multi-factor deduplication by Canonical URL, Normalized Title, and Source + Title.
 */
function filterTravelNews(articles = []) {
  if (!Array.isArray(articles)) return [];

  const travelPattern = new RegExp(config.travelKeywords.join('|'), 'i');
  const excludePattern = new RegExp(config.excludeKeywords.join('|'), 'i');

  const seenUrls = new Set();
  const seenTitles = new Set();
  const seenSourceTitles = new Set();

  return articles.filter((article) => {
    if (!article || !article.title || !article.title.trim()) return false;
    if (!article.description || !article.description.trim()) return false;
    if (!article.url || !article.url.trim()) return false;

    // Curated fallbacks bypass quality and noise filters
    if (article.id && String(article.id).startsWith('fb-')) {
      const canonicalTitle = cleanString(article.title.trim());
      if (seenTitles.has(canonicalTitle)) return false;
      seenTitles.add(canonicalTitle);
      return true;
    }

    // Check valid image for real articles
    if (!article.image || typeof article.image !== 'string' || !article.image.trim().startsWith('http')) return false;

    const title = article.title.trim();
    const description = article.description.trim();
    const url = article.url.trim();
    const sourceName = article.source?.name || '';
    const combinedText = `${title} ${description}`;



    // Exclude noise (politics, finance, sports, gossip)
    if (excludePattern.test(combinedText)) return false;

    // Must match travel keywords
    if (!travelPattern.test(combinedText)) return false;

    // 1. Deduplicate by Canonical URL
    const canonicalUrl = cleanUrl(url);
    if (canonicalUrl && seenUrls.has(canonicalUrl)) return false;

    // 2. Deduplicate by Normalized Title
    const canonicalTitle = cleanString(title);
    if (seenTitles.has(canonicalTitle)) return false;

    // 3. Deduplicate by Source Name + Title
    const canonicalSourceTitle = `${cleanString(sourceName)}_${canonicalTitle}`;
    if (seenSourceTitles.has(canonicalSourceTitle)) return false;

    // Add to deduplication sets
    if (canonicalUrl) seenUrls.add(canonicalUrl);
    seenTitles.add(canonicalTitle);
    seenSourceTitles.add(canonicalSourceTitle);

    return true;
  });
}

module.exports = filterTravelNews;
