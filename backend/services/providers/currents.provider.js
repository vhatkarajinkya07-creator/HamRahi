const axios = require('axios');
const BaseProvider = require('./base.provider');

/**
 * Currents API Provider Service
 * Official API Endpoint: https://api.currentsapi.services/v1/search
 */
class CurrentsProvider extends BaseProvider {
  constructor() {
    super('currents');
  }

  async fetchNews(queryOptions = {}) {
    const apiKey = process.env.CURRENTS_API_KEY;
    if (!apiKey) {
      return [];
    }

    const {
      search,
      scope,
      country,
      page = 1
    } = queryOptions;

    let keywords = search || 'travel';

    const params = {
      apiKey,
      language: 'en',
      keywords,
      page_number: Math.max(1, page)
    };

    if (scope === 'india' || (country && country.toLowerCase() === 'in')) {
      params.country = 'in';
    } else if (country && country !== 'all') {
      params.country = country.toLowerCase();
    }

    try {
      const response = await axios.get('https://api.currentsapi.services/v1/search', {
        params,
        timeout: 8000
      });

      if (!response.data || !Array.isArray(response.data.news)) {
        return [];
      }

      return response.data.news.map((item) => this.normalizeItem({
        id: item.id || `currents-${Math.random().toString(36).substring(2, 9)}`,
        title: item.title,
        description: item.description,
        url: item.url,
        image: item.image !== 'None' ? item.image : null,
        publishedAt: item.published,
        source: {
          name: item.author || 'Currents News',
          domain: item.url ? this.extractDomain(item.url) : 'currentsapi.services'
        }
      }, 'Currents News'));
    } catch (err) {
      return [];
    }
  }
}

module.exports = new CurrentsProvider();
