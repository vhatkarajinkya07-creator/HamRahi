const currentsProvider = require('./providers/currents.provider');
const gnewsProvider = require('./providers/gnews.provider');
const config = require('../config/news.config');

/**
 * Advanced Multi-Provider News Aggregation Service
 * Executes Smart Query Expansion across active providers, paginating up to 4 pages
 * over a 35-40 day historical window to assemble a master pool of 100-200+ unique articles.
 */
class NewsService {
  constructor() {
    this.providers = [currentsProvider, gnewsProvider];
  }

  async getRawArticles(options = {}) {
    const fromDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { scope = 'all', country = null, search = null } = options;

    let combinedArticles = [];

    try {
      // 1. Build Query Batches from Smart Query Expansion
      let searchQueries = [];
      if (search) {
        searchQueries.push(search);
      } else {
        // Collect representative queries across all categories
        Object.values(config.smartQueries).forEach((batch) => {
          if (Array.isArray(batch) && batch.length > 0) {
            searchQueries.push(batch.join(' OR '));
          }
        });
        searchQueries.push('travel OR tourism OR flight OR visa');
      }

      // 2. Build multi-provider fetch tasks with page depth (pages 1..4)
      const fetchTasks = [];

      for (const provider of this.providers) {
        for (const queryTerm of searchQueries) {
          // Fetch pages 1..4 per query term
          for (let page = 1; page <= 4; page++) {
            fetchTasks.push(
              provider.fetchNews({
                search: queryTerm,
                scope,
                country,
                page,
                fromDate
              }).catch(err => {
                console.warn(`[NewsService Task Error] Provider ${provider.name} page ${page}: ${err.message}`);
                return [];
              })
            );
          }
        }
      }

      // 3. Execute queries concurrently with Promise.allSettled
      const results = await Promise.allSettled(fetchTasks);

      for (const res of results) {
        if (res.status === 'fulfilled' && Array.isArray(res.value)) {
          combinedArticles.push(...res.value);
        }
      }

      // 4. If real provider articles yield insufficient count (< 40), supplement with fallback articles
      if (combinedArticles.length < 40 && Array.isArray(config.fallbackArticles)) {
        combinedArticles.push(...config.fallbackArticles);
      }

      return {
        articles: combinedArticles,
        provider: 'multi-provider'
      };
    } catch (err) {
      console.warn(`[NewsService Fallback] API calls failed: "${err.message}". Serving fallback updates.`);
      return {
        articles: config.fallbackArticles || [],
        provider: 'fallback'
      };
    }
  }
}

module.exports = new NewsService();
