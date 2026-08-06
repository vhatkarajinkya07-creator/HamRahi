/**
 * Categorize News Utility
 * Classifies travel articles into 7 canonical categories:
 * safety, weather, visa, adventure, festival, tourism, transport
 */

const CATEGORY_RULES = [
  {
    category: 'safety',
    pattern: /\b(flood|cyclone|landslide|earthquake|tsunami|warning|disaster|evacuation|strike|riot|hazard|advisory|danger|emergency|road closure)\b/i
  },
  {
    category: 'weather',
    pattern: /\b(weather|rain|heavy rainfall|monsoon|snow|snowfall|blizzard|heatwave|temperature|fog|cold wave|storm)\b/i
  },
  {
    category: 'visa',
    pattern: /\b(visa|passport|embassy|immigration|border|entry requirement|e-visa|permit|travel rules|entry rules)\b/i
  },
  {
    category: 'adventure',
    pattern: /\b(trek|trekking|mountain|hiking|expedition|peak|trail|safari|national park|climbing|wildlife|rafting|summit|mountaineering|alpine)\b/i
  },
  {
    category: 'festival',
    pattern: /\b(festival|carnival|fair|cultural|celebration|parade|heritage event|jubilee|festivities)\b/i
  },
  {
    category: 'transport',
    pattern: /\b(flight|airport|airline|aviation|railway|train|highway|road|transit|vande bharat|ferry|cruise|subway|metro|traffic|flight delay)\b/i
  },
  {
    category: 'tourism',
    pattern: /\b(tourism|travel|tourist|resort|destination|unesco|heritage|hotel|travel guide|vacation|spot|beach|attraction)\b/i
  }
];

function categorizeNews(title = '', description = '', categoryHint = '', tags = '', content = '') {
  const text = `${title} ${description} ${categoryHint} ${tags} ${content}`;

  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) {
      return rule.category;
    }
  }

  return 'tourism'; // default fallback category
}

module.exports = categorizeNews;
