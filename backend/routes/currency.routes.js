const express = require('express');
const axios = require('axios');
const router = express.Router();

let ratesCache = null;
let lastFetchTime = 0;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 60 minutes

router.get('/rates', async (req, res) => {
  const base = req.query.base || 'INR';

  // Return cached data if valid and matches base (for simplicity, assuming base is usually INR)
  // To properly support multiple bases, we would need to cache per base or just fetch USD base and convert.
  // Using open.er-api.com which is free and doesn't require an API key for basic usage, 
  // but if we use EXCHANGE_RATE_API_KEY we can use v6.exchangerate-api.com
  
  if (ratesCache && ratesCache.base_code === base && (Date.now() - lastFetchTime < CACHE_DURATION_MS)) {
    return res.json(ratesCache);
  }

  try {
    const apiKey = process.env.EXCHANGE_RATE_API_KEY;
    let url = '';
    
    if (apiKey && apiKey !== 'mock_key_for_hackathon') {
      url = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/${base}`;
    } else {
      // Fallback to a free, no-key API if key is missing/mocked
      url = `https://open.er-api.com/v6/latest/${base}`;
    }

    const response = await axios.get(url);
    
    // Normalize response from open.er-api or exchangerate-api
    const ratesData = {
      base_code: response.data.base_code || response.data.base,
      conversion_rates: response.data.conversion_rates || response.data.rates,
      time_last_update_unix: response.data.time_last_update_unix || Math.floor(Date.now() / 1000)
    };

    ratesCache = ratesData;
    lastFetchTime = Date.now();

    res.json(ratesData);
  } catch (error) {
    console.error("Exchange Rate API Error:", error.message);
    
    // If we have stale cache, serve it
    if (ratesCache) {
      return res.json({ ...ratesCache, is_stale: true });
    }
    
    res.status(503).json({ 
      message: 'Exchange rate temporarily unavailable', 
      error: error.message 
    });
  }
});

module.exports = router;
