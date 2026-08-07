/**
 * Base Abstract Provider Class
 * Defines common interface for news API providers (Currents, GNews, RSS, etc.)
 */
class BaseProvider {
  constructor(name) {
    if (this.constructor === BaseProvider) {
      throw new Error("Cannot instantiate abstract class BaseProvider directly");
    }
    this.name = name;
  }

  /**
   * Fetch news articles from the provider API.
   * @param {Object} queryOptions - Search parameters (query, page, fromDate, country, scope, limit)
   * @returns {Promise<Array>} List of raw/normalized article objects
   */
  async fetchNews(queryOptions = {}) {
    throw new Error(`fetchNews method must be implemented by subclass ${this.name}`);
  }

  /**
   * Extract domain name from a URL string safely.
   */
  extractDomain(urlStr) {
    try {
      if (!urlStr) return 'news.com';
      const url = new URL(urlStr);
      return url.hostname.replace(/^www\./, '');
    } catch {
      return 'news.com';
    }
  }

  /**
   * Standardize article structure across all providers.
   */
  normalizeItem(item = {}, defaultSource = 'News') {
    const title = (item.title || '').trim();
    const description = (item.description || item.content || item.snippet || title).trim();
    const url = item.url || item.link || '#';
    const image = (item.image && typeof item.image === 'string' && item.image.startsWith('http'))
      ? item.image
      : (item.urlToImage || item.image_url || null);
    const publishedAt = item.publishedAt || item.published || item.pubDate || new Date().toISOString();
    const sourceName = item.source?.name || item.author || item.source_id || defaultSource;
    const domain = item.source?.domain || this.extractDomain(url);

    return {
      id: item.id || url || `news-${Math.random().toString(36).substring(2, 9)}`,
      title,
      description,
      url,
      image,
      publishedAt,
      source: {
        name: sourceName,
        domain
      },
      provider: this.name
    };
  }
}

module.exports = BaseProvider;
