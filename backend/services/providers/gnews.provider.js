const axios = require('axios');
const BaseProvider = require('./base.provider');

/**
 * GNews API Provider Service
 * Official API Endpoint: https://gnews.io/api/v4/search
 */
class GNewsProvider extends BaseProvider {
  constructor() {
    super('gnews');
  }

  async fetchNews(queryOptions = {}) {
    const apiKey = process.env.GNEWS_API_KEY;
    if (!apiKey) {
      // Graceful fallback if GNEWS_API_KEY is not set
      return [];
    }

    const {
      search,
      scope,
      country,
      page = 1
    } = queryOptions;

    const query = search || 'travel OR tourism OR flight OR airport OR visa OR trek';

    // Format from date as YYYY-MM-DDTHH:mm:ssZ
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const startDate = thirtyDaysAgo.toISOString().replace(/\.\d{3}Z$/, 'Z');

    const params = {
      token: apiKey,
      lang: 'en',
      q: query,
      from: startDate,
      max: 10,
      page: Math.max(1, page)
    };

    if (scope === 'india' || (country && country.toLowerCase() === 'in')) {
      params.country = 'in';
    } else if (country && country !== 'all') {
      params.country = country.toLowerCase();
    }

    try {
      const response = await axios.get('https://gnews.io/api/v4/search', {
        params,
        timeout: 8000
      });

      if (!response.data || !Array.isArray(response.data.articles)) {
        return [];
      }

      return response.data.articles.map((item) => this.normalizeItem({
        id: item.url || `gnews-${Math.random().toString(36).substring(2, 9)}`,
        title: item.title,
        description: item.description,
        url: item.url,
        image: item.image,
        publishedAt: item.publishedAt,
        source: {
          name: item.source?.name || 'GNews',
          domain: item.source?.url ? this.extractDomain(item.source.url) : 'gnews.io'
        }
      }, 'GNews'));
    } catch (err) {
      console.warn(`[GNewsProvider Notice]: Fetch for query "${query}" page ${page}: ${err.message}`);
      return [];
    }
  }
}

module.exports = new GNewsProvider();
