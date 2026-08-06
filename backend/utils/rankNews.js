const config = require('../config/news.config');

/**
 * News Freshness & Relevance Ranking Engine
 * Computes a numeric relevance score for each article based on recency,
 * breaking status, publisher authority, destination specificity, and keyword weight.
 */

function calculateArticleScore(article) {
  let score = 0;
  const now = Date.now();
  const publishedMs = new Date(article.publishedAt || now).getTime();
  const ageHours = (now - publishedMs) / (1000 * 60 * 60);

  // 1. Recency Score (up to 40 pts)
  if (ageHours <= 6) {
    score += 40;
  } else if (ageHours <= 24) {
    score += 30;
  } else if (ageHours <= 72) {
    score += 20;
  } else if (ageHours <= 168) { // 7 days
    score += 15;
  } else if (ageHours <= 360) { // 15 days
    score += 10;
  } else {
    score += 5;
  }

  // 2. Breaking News Bonus (+20 pts)
  if (article.isBreaking || ageHours < 6) {
    score += 20;
  }

  // 3. Publisher Authority Bonus (+15 pts)
  const trustedDomains = (config.trustedPublishers || []).map(p => p.toLowerCase());
  const domain = (article.source?.domain || '').toLowerCase();
  const sourceName = (article.source?.name || '').toLowerCase();

  const isTrusted = trustedDomains.some(t => domain.includes(t) || sourceName.includes(t));
  if (isTrusted) {
    score += 15;
  }

  // 4. Affected Location / Destination Specificity (+15 pts)
  if (article.affectedLocation && article.affectedLocation !== 'Global' && article.affectedLocation !== 'India') {
    score += 15;
  } else if (article.affectedLocation) {
    score += 8;
  }

  // 5. Travel Keyword Relevance Density (+10 pts)
  const combinedText = `${article.title || ''} ${article.description || ''}`.toLowerCase();
  let keywordMatches = 0;
  for (const kw of (config.travelKeywords || [])) {
    if (combinedText.includes(kw.toLowerCase())) {
      keywordMatches++;
    }
  }
  score += Math.min(15, keywordMatches * 3);

  return score;
}

/**
 * Sorts array of articles in-place by calculated score descending.
 */
function rankNews(articles = []) {
  if (!Array.isArray(articles)) return [];

  const scoredArticles = articles.map(art => ({
    ...art,
    _rankScore: calculateArticleScore(art)
  }));

  scoredArticles.sort((a, b) => b._rankScore - a._rankScore);

  return scoredArticles.map(({ _rankScore, ...art }) => art);
}

module.exports = rankNews;
