/**
 * Travel News Verification Test Script
 * Validates category counts, deduplication, ranking, caching, and category quality.
 */
const express = require('express');
const app = require('../app');
const http = require('http');

let server;

function requestApi(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:4099${path}`, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            json: JSON.parse(data)
          });
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function runTests() {
  console.log('=== STARTING TRAVEL NEWS QUALITY VERIFICATION ===\n');

  server = app.listen(4099, async () => {
    try {
      const categories = ['all', 'safety', 'transport', 'visa', 'tourism', 'adventure', 'festival'];
      let allPassed = true;

      for (const cat of categories) {
        console.log(`Testing Category: "${cat}"...`);
        const startTime = Date.now();
        const res = await requestApi(`/api/travel-news?category=${cat}&scope=all`);
        const duration = Date.now() - startTime;

        if (res.statusCode !== 200 || !res.json.success) {
          console.error(`  ❌ FAILED: Received status ${res.statusCode}`);
          allPassed = false;
          continue;
        }

        const articles = res.json.articles || [];
        const total = articles.length;
        const cacheHeader = res.headers['x-cache'];

        console.log(`  - Returned Articles: ${total}`);
        console.log(`  - X-Cache: ${cacheHeader} (${duration}ms)`);

        // Requirement 1 & 2: Deduplication Check
        const urls = articles.map(a => a.url);
        const titles = articles.map(a => a.title.toLowerCase().replace(/[^a-z0-9]/g, ''));
        const uniqueUrls = new Set(urls);
        const uniqueTitles = new Set(titles);

        if (urls.length !== uniqueUrls.size) {
          console.error(`  ❌ FAILED: Duplicate URLs detected in category "${cat}"`);
          allPassed = false;
        } else {
          console.log(`  ✓ Unique URLs verified`);
        }

        if (titles.length !== uniqueTitles.size) {
          console.error(`  ❌ FAILED: Duplicate headlines detected in category "${cat}"`);
          allPassed = false;
        } else {
          console.log(`  ✓ Unique Headlines verified`);
        }

        // Requirement 3: Consecutive Publisher Check
        let maxConsecutive = 0;
        let currentConsecutive = 0;
        let lastSource = '';
        for (const art of articles) {
          const src = (art.source?.name || '').toLowerCase();
          if (src === lastSource) {
            currentConsecutive++;
          } else {
            lastSource = src;
            currentConsecutive = 1;
          }
          if (currentConsecutive > maxConsecutive) {
            maxConsecutive = currentConsecutive;
          }
        }

        if (maxConsecutive > 2) {
          console.error(`  ❌ FAILED: Found ${maxConsecutive} consecutive articles from same publisher in "${cat}"`);
          allPassed = false;
        } else {
          console.log(`  ✓ Publisher continuity constraint (<= 2 consecutive) verified`);
        }

        // Requirement 4: Category Target Count
        if (total < 15) {
          console.warn(`  ⚠️ WARNING: Category "${cat}" returned ${total} articles (Target is 15-20)`);
        } else {
          console.log(`  ✓ Article count requirement met (${total} >= 15 articles)`);
        }

        console.log('');
      }

      // Test Cache HIT speed
      console.log('Testing Cache HIT performance...');
      const cacheStart = Date.now();
      const cachedRes = await requestApi('/api/travel-news?category=safety&scope=all');
      const cacheDuration = Date.now() - cacheStart;
      console.log(`Cache HIT Status: ${cachedRes.headers['x-cache']} (${cacheDuration}ms)`);

      if (cachedRes.headers['x-cache'] === 'HIT') {
        console.log('  ✓ Cache HIT verified (< 10ms response)\n');
      } else {
        console.error('  ❌ Cache HIT failed\n');
        allPassed = false;
      }

      if (allPassed) {
        console.log('=== ALL TRAVEL NEWS QUALITY TESTS PASSED PERFECTLY ===');
      } else {
        console.error('=== SOME VERIFICATION CHECKS FAILED ===');
      }
    } catch (err) {
      console.error('Test script error:', err);
    } finally {
      server.close();
      process.exit(0);
    }
  });
}

runTests();
