import api from './api';

// Static mapping of common countries to their primary currency code
const countryToCurrencyMap = {
  'India': 'INR',
  'United States': 'USD',
  'USA': 'USD',
  'United Kingdom': 'GBP',
  'UK': 'GBP',
  'France': 'EUR',
  'Germany': 'EUR',
  'Italy': 'EUR',
  'Spain': 'EUR',
  'Japan': 'JPY',
  'United Arab Emirates': 'AED',
  'Dubai': 'AED',
  'Australia': 'AUD',
  'Canada': 'CAD',
  'Singapore': 'SGD',
  'Switzerland': 'CHF',
  'Indonesia': 'IDR',
  'Bali': 'IDR',
  'Thailand': 'THB',
  'Malaysia': 'MYR',
  'South Africa': 'ZAR',
  'Norway': 'NOK',
  'Sweden': 'SEK',
  'Denmark': 'DKK',
  'New Zealand': 'NZD',
  'Maldives': 'MVR',
  'Greece': 'EUR',
  'Iceland': 'ISK',
  'Brazil': 'BRL',
  'Morocco': 'MAD',
  'China': 'CNY',
  'Russia': 'RUB',
  'Mexico': 'MXN',
  'Turkey': 'TRY',
  'Netherlands': 'EUR',
  'Belgium': 'EUR',
  'Portugal': 'EUR',
  'Austria': 'EUR',
  'Egypt': 'EGP',
  'Vietnam': 'VND',
  'Philippines': 'PHP',
  'South Korea': 'KRW',
  'Nepal': 'NPR',
  'Sri Lanka': 'LKR',
  'Pakistan': 'PKR',
  'Bangladesh': 'BDT',
  'Argentina': 'ARS',
  'Colombia': 'COP',
  'Chile': 'CLP',
  'Peru': 'PEN',
  'Kenya': 'KES',
  'Nigeria': 'NGN',
  'Saudi Arabia': 'SAR',
  'Israel': 'ILS',
  'Qatar': 'QAR',
  'Kuwait': 'KWD',
  'Poland': 'PLN',
  'Czechia': 'CZK',
  'Czech Republic': 'CZK',
  'Hungary': 'HUF',
  'Romania': 'RON',
  'Ireland': 'EUR',
  'Finland': 'EUR',
  'Croatia': 'EUR',
  'Serbia': 'RSD',
  'Bulgaria': 'BGN',
  'Taiwan': 'TWD',
  'Hong Kong': 'HKD',
  'Macau': 'MOP',
  'Fiji': 'FJD',
  // Specific destinations from data:
  'Swiss Alps': 'CHF',
  'Tokyo': 'JPY',
  'Paris': 'EUR',
  'Ladakh': 'INR',
  'Cape Town': 'ZAR',
  'Banff': 'CAD',
  'Santorini': 'EUR',
  'Amazon Rainforest': 'BRL',
  'New York City': 'USD',
  'Sahara Desert': 'MAD',
  'Queenstown': 'NZD'
  // Default fallback will be handled in the component
};

// Static cost-of-living index relative to India (India = 100)
// This means a country with 150 is 50% more expensive than India.
// A country with 80 is 20% cheaper than India.
const costIndexMap = {
  'India': 100,
  'United States': 350,
  'USA': 350,
  'United Kingdom': 300,
  'UK': 300,
  'France': 280,
  'Germany': 270,
  'Italy': 250,
  'Spain': 220,
  'Japan': 260,
  'United Arab Emirates': 280,
  'Dubai': 280,
  'Australia': 340,
  'Canada': 320,
  'Singapore': 360,
  'Switzerland': 450,
  'Indonesia': 90,
  'Bali': 95,
  'Thailand': 110,
  'Malaysia': 120,
  'South Africa': 150,
  'Norway': 400,
  'Sweden': 310,
  'Denmark': 330,
  'New Zealand': 310,
  'Maldives': 220,
  'Greece': 190,
  'Iceland': 450,
  'Brazil': 110,
  'Morocco': 95,
  // Specific destinations from data:
  'Swiss Alps': 450,
  'Tokyo': 260,
  'Paris': 280,
  'Ladakh': 100,
  'Cape Town': 150,
  'Banff': 320,
  'Santorini': 190,
  'Amazon Rainforest': 110,
  'New York City': 350,
  'Sahara Desert': 95,
  'Queenstown': 310
};

// Estimated travel costs in INR (Base prices in India)
const baseCostsINR = {
  meal: 300,
  coffee: 150,
  hotel: 3000,
  taxi: 200
};

class CurrencyService {
  constructor() {
    this.ratesCache = null;
    this.lastFetchTime = 0;
    this.fetchPromise = null;
  }

  async getRates(base = 'INR') {
    // If we have a cached response that is fresh (< 5 mins in frontend, though backend caches for 60 mins), use it
    const CACHE_TTL = 5 * 60 * 1000;
    if (this.ratesCache && this.ratesCache.base_code === base && (Date.now() - this.lastFetchTime < CACHE_TTL)) {
      return this.ratesCache;
    }

    // Prevent concurrent identical requests
    if (this.fetchPromise) {
      return this.fetchPromise;
    }

    this.fetchPromise = api.get(`/currency/rates?base=${base}`)
      .then(response => {
        this.ratesCache = response.data;
        this.lastFetchTime = Date.now();
        this.fetchPromise = null;
        return this.ratesCache;
      })
      .catch(error => {
        this.fetchPromise = null;
        console.error("Currency Service Error:", error);
        
        // If API fails but we have stale cache, return it
        if (this.ratesCache) {
          return this.ratesCache;
        }
        
        throw new Error("Exchange rate temporarily unavailable");
      });

    return this.fetchPromise;
  }

  convert(amount, fromRate, toRate) {
    if (!fromRate || !toRate) return 0;
    // fromRate is how many of 'from' currency equals 1 base currency
    // toRate is how many of 'to' currency equals 1 base currency
    // amount in base = amount / fromRate
    // amount in to = (amount / fromRate) * toRate
    return (amount / fromRate) * toRate;
  }

  getCurrencyForCountry(country) {
    if (!country) return null;
    // Try exact match
    if (countryToCurrencyMap[country]) return countryToCurrencyMap[country];
    
    // Try case-insensitive matching or substring (e.g. "Republic of France" -> "France")
    const lowerCountry = country.toLowerCase();
    for (const [key, value] of Object.entries(countryToCurrencyMap)) {
      if (lowerCountry.includes(key.toLowerCase())) {
        return value;
      }
    }
    
    return null;
  }

  getCostComparison(destinationCountry, startCountry = null, fromCurrency = null) {
    if (!destinationCountry) return null;
    
    let destIndex = null;
    const lowerCountry = destinationCountry.toLowerCase();
    
    for (const [key, value] of Object.entries(costIndexMap)) {
      if (lowerCountry.includes(key.toLowerCase())) {
        destIndex = value;
        break;
      }
    }

    if (!destIndex) return null;

    // Determine the base country name
    let effectiveStartCountry = startCountry;
    
    // If no startCountry is provided, try to guess it from the fromCurrency
    if (!effectiveStartCountry && fromCurrency) {
      const currencyToCountryMap = {
        'INR': 'India',
        'USD': 'United States',
        'EUR': 'France',
        'GBP': 'United Kingdom',
        'JPY': 'Japan',
        'AED': 'United Arab Emirates',
        'AUD': 'Australia',
        'CAD': 'Canada',
        'SGD': 'Singapore',
        'CHF': 'Switzerland',
        'IDR': 'Indonesia',
        'THB': 'Thailand',
        'MYR': 'Malaysia',
        'ZAR': 'South Africa',
        'MVR': 'Maldives',
        'ISK': 'Iceland',
        'BRL': 'Brazil',
        'MAD': 'Morocco',
        'NZD': 'New Zealand'
      };
      effectiveStartCountry = currencyToCountryMap[fromCurrency];
    }
    
    // Default to India if still nothing
    if (!effectiveStartCountry) {
      effectiveStartCountry = 'India';
    }

    let baseIndex = 100; // Default India
    let baseName = 'India';
    
    if (effectiveStartCountry) {
      const lowerStart = effectiveStartCountry.toLowerCase();
      for (const [key, value] of Object.entries(costIndexMap)) {
        if (lowerStart.includes(key.toLowerCase())) {
          baseIndex = value;
          // Use the clean key name from our map instead of the messy user input string
          baseName = key;
          break;
        }
      }
    }

    const differencePercent = Math.round(((destIndex - baseIndex) / baseIndex) * 100);
    
    let verdict = "";
    let type = "similar"; // 'cheaper', 'expensive', 'similar'
    
    if (differencePercent > 10) {
      verdict = `Around ${differencePercent}% more expensive than ${baseName}`;
      type = "expensive";
    } else if (differencePercent < -10) {
      verdict = `Around ${Math.abs(differencePercent)}% cheaper than ${baseName}`;
      type = "cheaper";
    } else {
      verdict = `Costs are roughly similar to ${baseName}`;
      type = "similar";
    }

    // Calculate approximate items
    const multiplier = destIndex / baseIndex;
    const items = {
      meal: { base: baseCostsINR.meal, dest: Math.round(baseCostsINR.meal * multiplier) },
      coffee: { base: baseCostsINR.coffee, dest: Math.round(baseCostsINR.coffee * multiplier) },
      hotel: { base: baseCostsINR.hotel, dest: Math.round(baseCostsINR.hotel * multiplier) },
      taxi: { base: baseCostsINR.taxi, dest: Math.round(baseCostsINR.taxi * multiplier) }
    };

    return { verdict, type, items, differencePercent };
  }
}

export default new CurrencyService();
