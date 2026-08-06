const newsService = require('../services/news.service');
const cacheNews = require('../utils/cacheNews');
const filterTravelNews = require('../utils/filterNews');
const normalizeNews = require('../utils/normalizeNews');
const rankNews = require('../utils/rankNews');
const applyDiversityFilter = require('../utils/diversityFilter');
const config = require('../config/news.config');

/**
 * Travel News Controller
 * Handles GET /api/travel-news
 */
exports.getTravelNews = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    // Ensure target output returns 15-20 articles for carousel
    const requestedLimit = parseInt(req.query.limit, 10);
    const limit = (requestedLimit && requestedLimit > 6) ? Math.min(30, requestedLimit) : 20;

    const category = (req.query.category || 'all').toLowerCase();
    const scope = (req.query.scope || 'all').toLowerCase();
    const country = req.query.country || null;
    const destination = req.query.destination || null;
    const search = req.query.search || null;

    const queryOptions = { page, limit, category, scope, country, destination, search };
    const masterKey = cacheNews.getMasterKey(scope, country || '');

    let cachedMasterObj = cacheNews.get(masterKey);
    let cacheHit = true;
    let fullPool = [];
    let providerName = 'multi-provider';

    // 1. Check Master Cache. If MISS, fetch, filter, normalize, rank, and cache
    if (!cachedMasterObj) {
      cacheHit = false;
      const { articles: rawArticles, provider } = await newsService.getRawArticles(queryOptions);

      // Filter noise & multi-factor deduplicate
      const travelArticles = filterTravelNews(rawArticles);

      // Normalize metadata
      const normalizedArticles = travelArticles.map(normalizeNews);

      // Rank by Freshness & Relevance Engine
      fullPool = rankNews(normalizedArticles);
      providerName = provider || 'multi-provider';

      // Store in Master Cache (30-minute TTL)
      cacheNews.set(masterKey, { masterPool: fullPool, provider: providerName });
    } else {
      fullPool = cachedMasterObj.masterPool || [];
      providerName = cachedMasterObj.provider || 'multi-provider';
    }

    let articles = [...fullPool];

    // 2. Filter by Scope if specified
    if (scope && scope !== 'all') {
      articles = articles.filter((art) => art.scope === scope);
    }

    // 3. Filter by Destination if specified
    if (destination) {
      const destLower = destination.toLowerCase();
      articles = articles.filter((art) =>
        (art.affectedLocation && art.affectedLocation.toLowerCase().includes(destLower)) ||
        art.title.toLowerCase().includes(destLower) ||
        art.description.toLowerCase().includes(destLower)
      );
    }

    // 4. Filter by Search keyword if specified
    if (search) {
      const searchLower = search.toLowerCase();
      articles = articles.filter((art) =>
        art.title.toLowerCase().includes(searchLower) ||
        art.description.toLowerCase().includes(searchLower)
      );
    }

    // 5. Category Filtering & Borrowing Strategy
    let categoryArticles = [];

    if (category === 'all') {
      categoryArticles = articles;
    } else if (category === 'safety') {
      // Safety & Weather combined filter for frontend tab
      categoryArticles = articles.filter((art) => art.category === 'safety' || art.category === 'weather');
    } else {
      categoryArticles = articles.filter((art) => art.category === category);
    }

    // If category has fewer than 10 articles, borrow relevant travel items from related categories or fallback
    if (categoryArticles.length < 10) {
      const existingIds = new Set(categoryArticles.map(a => a.id || a.url));

      // Related category fallback mapping
      const relatedMap = {
        transport: ['tourism', 'safety'],
        adventure: ['tourism', 'weather', 'festival'],
        tourism: ['festival', 'adventure', 'transport'],
        visa: ['tourism', 'transport'],
        festival: ['tourism', 'adventure'],
        safety: ['weather', 'transport'],
        weather: ['safety', 'adventure']
      };

      const relatedCats = relatedMap[category] || ['tourism'];

      // Borrow from related real articles first
      for (const relCat of relatedCats) {
        if (categoryArticles.length >= 10) break;
        const candidates = articles.filter(a => a.category === relCat && !existingIds.has(a.id || a.url));
        for (const cand of candidates) {
          if (categoryArticles.length >= 10) break;
          categoryArticles.push(cand);
          existingIds.add(cand.id || cand.url);
        }
      }

      // If still fewer than 10, draw from curated fallbacks matching category or scope
      if (categoryArticles.length < 10 && Array.isArray(config.fallbackArticles)) {
        const fallbacks = config.fallbackArticles.map(normalizeNews);
        for (const fb of fallbacks) {
          if (categoryArticles.length >= 10) break;
          const fbKey = fb.id || fb.url;
          if (!existingIds.has(fbKey)) {
            categoryArticles.push(fb);
            existingIds.add(fbKey);
          }
        }
      }
    }

    // Re-rank category pool to ensure top items appear first
    categoryArticles = rankNews(categoryArticles);

    // 6. Apply Category Diversity Guardrails (max 2-3 per location, max 2 per source, consecutive limit)
    const diverseArticles = applyDiversityFilter(categoryArticles, limit);

    // 7. Paginate / Slice output
    const total = diverseArticles.length;
    const startIndex = (page - 1) * limit;
    const paginatedArticles = diverseArticles.slice(startIndex, startIndex + limit);

    const responsePayload = {
      success: true,
      cached: cacheHit,
      provider: providerName,
      page,
      limit,
      total,
      filters: {
        category,
        scope,
        country,
        destination,
        search
      },
      articles: paginatedArticles
    };

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    return res.status(200).json(responsePayload);
  } catch (error) {
    console.error('[TravelNews Controller Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch travel news',
      error: error.message
    });
  }
};
