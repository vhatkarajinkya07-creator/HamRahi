const NodeCache = require('node-cache');

/**
 * Cache News Utility
 * Implements 30-minute Time-To-Live (stdTTL: 1800 seconds).
 * Caches the master merged & categorized dataset globally so category tab switches
 * filter directly in-memory without triggering extra API calls.
 */
class NewsCache {
  constructor(ttlSeconds = 1800) {
    this.cache = new NodeCache({
      stdTTL: ttlSeconds,
      checkperiod: 120,
      useClones: false
    });
  }

  getMasterKey(scope = 'all', country = '') {
    return `master_pool_${scope}_${country}`.toLowerCase();
  }

  generateKey(queryOptions = {}) {
    const {
      page = 1,
      limit = 20,
      category = 'all',
      scope = 'all',
      country = '',
      destination = '',
      search = ''
    } = queryOptions;

    return `news_${page}_${limit}_${category}_${scope}_${country}_${destination}_${search}`.toLowerCase();
  }

  get(key) {
    return this.cache.get(key) || null;
  }

  set(key, data, ttl) {
    if (ttl) {
      this.cache.set(key, data, ttl);
    } else {
      this.cache.set(key, data);
    }
  }

  clear() {
    this.cache.flushAll();
  }
}

module.exports = new NewsCache(1800); // 30 minutes TTL
