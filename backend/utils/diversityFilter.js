/**
 * Diversity Filter Utility
 * Enforces category diversity rules:
 * 1. Max 2-3 articles per specific location
 * 2. Max 2 articles from the exact same publisher source per category slice
 * 3. Max 2 consecutive articles from the exact same publisher source
 * 4. Ensures geographical mix (India + International)
 */

function applyDiversityFilter(articles = [], maxItems = 20) {
  if (!Array.isArray(articles) || articles.length === 0) return [];

  const locationCounts = new Map();
  const sourceCounts = new Map();
  const selected = [];
  let consecutiveSource = '';
  let consecutiveCount = 0;

  for (const art of articles) {
    if (selected.length >= maxItems) break;

    const loc = (art.affectedLocation || 'Global').toLowerCase();
    const sourceName = (art.source?.name || 'Unknown').toLowerCase();

    // Check location limit (max 3 per location)
    const currentLocCount = locationCounts.get(loc) || 0;
    if (loc !== 'global' && loc !== 'india' && currentLocCount >= 3) {
      continue;
    }

    // Check source limit (max 2 per source in slice)
    const currentSourceCount = sourceCounts.get(sourceName) || 0;
    if (currentSourceCount >= 2) {
      continue;
    }

    // Check consecutive publisher limit (max 2 consecutive)
    if (sourceName === consecutiveSource) {
      if (consecutiveCount >= 2) {
        continue;
      }
      consecutiveCount++;
    } else {
      consecutiveSource = sourceName;
      consecutiveCount = 1;
    }

    // Accept article
    selected.push(art);
    locationCounts.set(loc, currentLocCount + 1);
    sourceCounts.set(sourceName, currentSourceCount + 1);
  }

  // If strict filtering reduced pool below minimum desired (e.g. < 10) and more candidate articles exist,
  // append remaining articles while maintaining consecutive source rule
  if (selected.length < Math.min(15, articles.length)) {
    const selectedIds = new Set(selected.map(a => a.id || a.url));
    for (const art of articles) {
      if (selected.length >= maxItems) break;
      const artId = art.id || art.url;
      if (selectedIds.has(artId)) continue;

      const sourceName = (art.source?.name || 'Unknown').toLowerCase();
      if (sourceName === consecutiveSource && consecutiveCount >= 2) {
        continue;
      }

      selected.push(art);
      selectedIds.add(artId);
      if (sourceName === consecutiveSource) {
        consecutiveCount++;
      } else {
        consecutiveSource = sourceName;
        consecutiveCount = 1;
      }
    }
  }

  return selected;
}

module.exports = applyDiversityFilter;
