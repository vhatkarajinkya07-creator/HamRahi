/**
 * Travel News Configuration
 * Contains keyword rules, trusted publishers, location lookup tables, provider settings,
 * smart query batches, and realistic fallbacks.
 */

module.exports = {
  defaultProvider: process.env.NEWS_PROVIDER || 'currents',

  // Trusted publishers for authority scoring
  trustedPublishers: [
    'bbc', 'reuters', 'timesofindia', 'times of india', 'cnn', 'thehindu', 'the hindu',
    'indianexpress', 'indian express', 'national geographic', 'lonely planet', 'cn traveler',
    'travel+leisure', 'bloomberg', 'al jazeera', 'hindustan times', 'economic times', 'afp'
  ],

  // Comprehensive travel filtering keywords
  travelKeywords: [
    'travel', 'tourism', 'tourist', 'airport', 'airline', 'flight', 'aviation',
    'passport', 'visa', 'expedition', 'trek', 'trekking', 'hiking', 'mountain', 'backpacking',
    'flood', 'cyclone', 'landslide', 'weather', 'earthquake', 'snow', 'monsoon', 'storm',
    'national park', 'adventure', 'transport', 'railway', 'train', 'highway', 'road closure',
    'cruise', 'hotel', 'resort', 'unesco', 'heritage', 'destination', 'cultural', 'festival',
    'carnival', 'embassy', 'border', 'immigration', 'advisory', 'flight delay'
  ],

  // Words to explicitly filter out (Politics, Finance, Sports, Gossip, Unrelated Crime)
  excludeKeywords: [
    'election', 'political scandal', 'parliament vote', 'prime minister vote', 'sports score',
    'nfl', 'nba', 'ipl', 'match highlights', 'box office', 'movie review', 'crypto', 'stock market',
    'earnings report', 'wall street', 'celebrity gossip', 'murder case', 'court trial', 'nfl draft',
    'politics', 'finance', 'sports', 'entertainment', 'unrelated crime'
  ],

  // Category Smart Query Expansion term batches
  smartQueries: {
    safety: ['flood', 'landslide', 'earthquake', 'cyclone', 'travel advisory', 'road closure', 'disaster', 'rescue'],
    weather: ['weather', 'rainfall', 'monsoon', 'snowfall', 'storm', 'heatwave', 'fog', 'heavy rain'],
    transport: ['airport', 'airline', 'flight delay', 'aviation', 'railway', 'train', 'metro', 'ferry', 'cruise', 'highway'],
    visa: ['visa', 'passport', 'immigration', 'embassy', 'border', 'entry rules'],
    adventure: ['trek', 'hiking', 'expedition', 'mountaineering', 'climbing', 'camping', 'national park'],
    tourism: ['tourism', 'travel destination', 'UNESCO', 'heritage', 'beach', 'hill station', 'resort', 'backpacking'],
    festival: ['festival', 'carnival', 'cultural event', 'tourism festival', 'fair']
  },

  // Known location keywords for destination extraction
  locationMap: [
    // Indian locations
    { name: 'Assam', scope: 'india', keywords: ['assam', 'guwahati', 'kaziranga', 'brahmaputra'] },
    { name: 'Goa', scope: 'india', keywords: ['goa', 'panaji', 'calangute', 'baga', 'anjuna'] },
    { name: 'Ladakh', scope: 'india', keywords: ['ladakh', 'leh', 'pangong', 'khardung'] },
    { name: 'Kerala', scope: 'india', keywords: ['kerala', 'kochi', 'munnar', 'wayanad', 'alleppey'] },
    { name: 'Himachal Pradesh', scope: 'india', keywords: ['himachal', 'manali', 'shimla', 'dharamshala', 'spiti', 'kasol'] },
    { name: 'Uttarakhand', scope: 'india', keywords: ['uttarakhand', 'kedarnath', 'rishikesh', 'nainital', 'mussoorie', 'auli'] },
    { name: 'Kashmir', scope: 'india', keywords: ['kashmir', 'srinagar', 'gulmarg', 'pahalgam'] },
    { name: 'Mumbai', scope: 'india', keywords: ['mumbai', 'bombay', 'chhatrapati shivaji'] },
    { name: 'Delhi', scope: 'india', keywords: ['delhi', 'new delhi', 'indira gandhi international'] },
    { name: 'Rajasthan', scope: 'india', keywords: ['rajasthan', 'jaipur', 'udaipur', 'jaisalmer', 'jodhpur'] },
    { name: 'Sikkim', scope: 'india', keywords: ['sikkim', 'gangtok', 'nathula'] },
    { name: 'Karnataka', scope: 'india', keywords: ['karnataka', 'bengaluru', 'bangalore', 'coorg', 'hampi'] },
    { name: 'Tamil Nadu', scope: 'india', keywords: ['tamil nadu', 'chennai', 'ooty', 'kodaikanal', 'rameshwaram'] },
    { name: 'Andaman & Nicobar', scope: 'india', keywords: ['andaman', 'port blair', 'havelock', 'neil island'] },

    // International locations
    { name: 'Japan', scope: 'international', keywords: ['japan', 'tokyo', 'kyoto', 'osaka', 'mount fuji'] },
    { name: 'Bali', scope: 'international', keywords: ['bali', 'denpasar', 'ubud', 'indonesia'] },
    { name: 'Thailand', scope: 'international', keywords: ['thailand', 'bangkok', 'phuket', 'chiang mai', 'pattaya'] },
    { name: 'France', scope: 'international', keywords: ['france', 'paris', 'nice', 'lyon'] },
    { name: 'Switzerland', scope: 'international', keywords: ['switzerland', 'swiss', 'zurich', 'geneva', 'alps'] },
    { name: 'Nepal', scope: 'international', keywords: ['nepal', 'kathmandu', 'everest', 'pokhara'] },
    { name: 'United Kingdom', scope: 'international', keywords: ['uk', 'london', 'heathrow', 'england', 'scotland'] },
    { name: 'Dubai', scope: 'international', keywords: ['dubai', 'uae', 'abu dhabi', 'emirates'] },
    { name: 'Singapore', scope: 'international', keywords: ['singapore', 'changi'] },
    { name: 'Vietnam', scope: 'international', keywords: ['vietnam', 'hanoi', 'da nang', 'ho chi minh'] },
    { name: 'Maldives', scope: 'international', keywords: ['maldives', 'male'] },
    { name: 'Italy', scope: 'international', keywords: ['italy', 'rome', 'venice', 'florence', 'milan'] },
    { name: 'USA', scope: 'international', keywords: ['usa', 'united states', 'new york', 'california', 'hawaii'] }
  ],

  // Backup fallback pool (Used strictly as last resort if providers yield insufficient results)
  fallbackArticles: [
    // Safety & Weather (India & International)
    {
      id: 'fb-saf-1',
      title: 'Assam Issues Highway & Rail Advisory Amid Active Monsoon Disruption',
      description: 'State transport authorities in Assam have issued caution for travelers along major national highways following localized waterlogging in lower valley regions.',
      category: 'safety',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      source: { name: 'BBC News', domain: 'bbc.com' },
      url: 'https://www.bbc.com/news/world-asia-india-1',
      image: null,
      affectedLocation: 'Assam'
    },
    {
      id: 'fb-saf-2',
      title: 'Monsoon Heavy Rainfall Triggers Travel Advisory Across Western Ghats Routes',
      description: 'Disaster management teams release updated travel warnings for scenic mountain highways connecting Goa and coastal Karnataka.',
      category: 'safety',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      source: { name: 'Times of India', domain: 'timesofindia.indiatimes.com' },
      url: 'https://timesofindia.indiatimes.com/travel-safety-1',
      image: null,
      affectedLocation: 'Karnataka'
    },
    {
      id: 'fb-saf-3',
      title: 'Japan Weather Agency Alerts Coastal Regions for Seasonal Typhoon Trajectory',
      description: 'Flight operators and high-speed rail lines in southern Japan announce potential itinerary shifts ahead of incoming typhoon conditions.',
      category: 'safety',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
      source: { name: 'Reuters', domain: 'reuters.com' },
      url: 'https://www.reuters.com/world/asia-pacific/japan-weather-1',
      image: null,
      affectedLocation: 'Japan'
    },
    {
      id: 'fb-wea-1',
      title: 'Himachal Pradesh Launches Live Weather Tracking App for Alpine Hikers',
      description: 'Himachal Tourism introduces a dedicated mobile alert service broadcasting real-time atmospheric conditions and snow forecasts for Manali and Spiti visitors.',
      category: 'weather',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
      source: { name: 'The Hindu', domain: 'thehindu.com' },
      url: 'https://www.thehindu.com/news/national/himachal-weather-1',
      image: null,
      affectedLocation: 'Himachal Pradesh'
    },
    {
      id: 'fb-wea-2',
      title: 'Swiss Alps Ski Resorts Prepare Early Slopes Following Record Early Snowfall',
      description: 'Alpine meteorological reports confirm fresh powder across Zermatt and St. Moritz, opening early ski corridors for international travelers.',
      category: 'weather',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 400).toISOString(),
      source: { name: 'CNN News', domain: 'cnn.com' },
      url: 'https://edition.cnn.com/travel/swiss-snowfall-1',
      image: null,
      affectedLocation: 'Switzerland'
    },

    // Transport (India & International)
    {
      id: 'fb-tra-1',
      title: 'Direct High-Speed Vande Bharat Service Connecting Key Northern Tourism Hubs',
      description: 'Indian Railways introduces a direct semi-high speed service connecting cultural heritage centers, reducing transit duration by 3 hours.',
      category: 'transport',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
      source: { name: 'Times of India', domain: 'timesofindia.indiatimes.com' },
      url: 'https://timesofindia.indiatimes.com/vande-bharat-1',
      image: null,
      affectedLocation: 'Delhi'
    },
    {
      id: 'fb-tra-2',
      title: 'Delhi Airport Opens New Automated Passenger Transit System at Terminal 3',
      description: 'Indira Gandhi International Airport upgrades terminal transfer infrastructure to accelerate international-to-domestic flight connections.',
      category: 'transport',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 250).toISOString(),
      source: { name: 'Indian Express', domain: 'indianexpress.com' },
      url: 'https://indianexpress.com/delhi-airport-transit-1',
      image: null,
      affectedLocation: 'Delhi'
    },
    {
      id: 'fb-tra-3',
      title: 'London Heathrow Introduces Biometric Passport Gates for Faster Terminal Clearance',
      description: 'UK Border Force expands automated e-Gates at Heathrow Airport to streamline international passenger arrival queues during summer travel peak.',
      category: 'transport',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 350).toISOString(),
      source: { name: 'BBC News', domain: 'bbc.com' },
      url: 'https://www.bbc.com/news/uk-heathrow-1',
      image: null,
      affectedLocation: 'United Kingdom'
    },

    // Visa & Entry (India & International)
    {
      id: 'fb-vis-1',
      title: 'Japan Expands Digital e-Visa Processing Time to Under 5 Working Days',
      description: 'Japan Ministry of Foreign Affairs expands online e-Visa application eligibility for international tourists, streamlining pre-arrival entry approvals.',
      category: 'visa',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
      source: { name: 'Reuters', domain: 'reuters.com' },
      url: 'https://www.reuters.com/world/asia-pacific/japan-evisa-1',
      image: null,
      affectedLocation: 'Japan'
    },
    {
      id: 'fb-vis-2',
      title: 'Thailand Extends Temporary Visa Exemption Policy for International Arrivals',
      description: 'Thailand Ministry of Tourism confirms temporary visa fee waivers and extended 60-day entry permits for arriving passengers at Bangkok Suvarnabhumi Airport.',
      category: 'visa',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 280).toISOString(),
      source: { name: 'BBC News', domain: 'bbc.com' },
      url: 'https://www.bbc.com/news/world-asia-thailand-visa-1',
      image: null,
      affectedLocation: 'Thailand'
    },
    {
      id: 'fb-vis-3',
      title: 'India Streamlines Overseas e-Tourist Visa Formalities Across 160 International Airports',
      description: 'Ministry of External Affairs launches an updated digital portal enabling fast-track e-Visa authorization for incoming global heritage travelers.',
      category: 'visa',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 380).toISOString(),
      source: { name: 'The Hindu', domain: 'thehindu.com' },
      url: 'https://www.thehindu.com/news/national/india-evisa-1',
      image: null,
      affectedLocation: 'India'
    },

    // Adventure (India & International)
    {
      id: 'fb-adv-1',
      title: 'Ladakh Reopens High Altitude Mountain Passes Following Early Snow Clearance',
      description: 'Border Roads Organisation successfully completes snow clearance along Khardung La and Chang La passes, granting adventure trekkers access to Nubra Valley.',
      category: 'adventure',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
      source: { name: 'The Hindu', domain: 'thehindu.com' },
      url: 'https://www.thehindu.com/news/national/ladakh-passes-1',
      image: null,
      affectedLocation: 'Ladakh'
    },
    {
      id: 'fb-adv-2',
      title: 'Uttarakhand Wildlife Department Opens New Eco-Trekking Trails in Kedarnath Sanctuary',
      description: 'Forest officials inaugurate certified guided wilderness trails in the Garhwal Himalayas offering alpine views and wildlife conservation tours.',
      category: 'adventure',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 700).toISOString(),
      source: { name: 'Indian Express', domain: 'indianexpress.com' },
      url: 'https://indianexpress.com/uttarakhand-trekking-1',
      image: null,
      affectedLocation: 'Uttarakhand'
    },
    {
      id: 'fb-adv-3',
      title: 'Nepal Tourism Regulates Mount Everest & Annapurna Circuit Expedition Permits',
      description: 'Nepal Department of Tourism mandates experienced local Sherpa guide accompaniment for all high-altitude trekkers along Everest Base Camp routes.',
      category: 'adventure',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 800).toISOString(),
      source: { name: 'Reuters', domain: 'reuters.com' },
      url: 'https://www.reuters.com/lifestyle/nepal-everest-1',
      image: null,
      affectedLocation: 'Nepal'
    },

    // Festival (India & International)
    {
      id: 'fb-fes-1',
      title: 'Goa Unveils Heritage Carnival Schedule Featuring Coastal Parades & Festivals',
      description: 'Goa Tourism Board announces dates for the annual spring carnival featuring cultural floats, live music exhibitions, and heritage parades across Panaji and Margao.',
      category: 'festival',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
      source: { name: 'Times of India', domain: 'timesofindia.indiatimes.com' },
      url: 'https://timesofindia.indiatimes.com/goa-carnival-1',
      image: null,
      affectedLocation: 'Goa'
    },
    {
      id: 'fb-fes-2',
      title: 'Rajasthan Tourism Prepares for Annual Desert Festival in Jaisalmer Fort Precincts',
      description: 'The Golden City of Jaisalmer prepares for desert folk music celebrations, camel safaris, and traditional artisan expos drawing global visitors.',
      category: 'festival',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 460).toISOString(),
      source: { name: 'The Hindu', domain: 'thehindu.com' },
      url: 'https://www.thehindu.com/news/national/rajasthan-desert-festival-1',
      image: null,
      affectedLocation: 'Rajasthan'
    },
    {
      id: 'fb-fes-3',
      title: 'Kyoto Cherry Blossom Festival Draws Global Travelers for Spring Heritage Parades',
      description: 'Japan tourism boards unveil illuminated night garden viewings across historic temples in Kyoto during peak seasonal bloom.',
      category: 'festival',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 560).toISOString(),
      source: { name: 'BBC News', domain: 'bbc.com' },
      url: 'https://www.bbc.com/news/world-asia-kyoto-1',
      image: null,
      affectedLocation: 'Japan'
    },

    // Tourism (India & International)
    {
      id: 'fb-tou-1',
      title: 'Kerala Backwaters Recognized Among Top Sustainable Global Destinations',
      description: 'Kerala Tourism receives global eco-hospitality recognition for houseboats running on clean solar power along Alleppey and Kumarakom channels.',
      category: 'tourism',
      scope: 'india',
      publishedAt: new Date(Date.now() - 1000 * 60 * 500).toISOString(),
      source: { name: 'Times of India', domain: 'timesofindia.indiatimes.com' },
      url: 'https://timesofindia.indiatimes.com/kerala-backwaters-1',
      image: null,
      affectedLocation: 'Kerala'
    },
    {
      id: 'fb-tou-2',
      title: 'Bali Enhances Eco-Tourism Guidelines for Popular Island Destination Spots',
      description: 'Indonesia tourism authorities implement updated sustainability standards and local guide requirements across Mount Batur and Ubud trail networks.',
      category: 'tourism',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 720).toISOString(),
      source: { name: 'Reuters', domain: 'reuters.com' },
      url: 'https://www.reuters.com/lifestyle/bali-ecotourism-1',
      image: null,
      affectedLocation: 'Bali'
    },
    {
      id: 'fb-tou-3',
      title: 'UNESCO Designates Ancient Heritage Sites in Vietnam for Preserved Visitor Access',
      description: 'Vietnam Culture Ministry opens enhanced preservation zones in Hoi An Ancient Town and Ha Long Bay to welcome international cultural enthusiasts.',
      category: 'tourism',
      scope: 'international',
      publishedAt: new Date(Date.now() - 1000 * 60 * 820).toISOString(),
      source: { name: 'CNN News', domain: 'cnn.com' },
      url: 'https://edition.cnn.com/travel/vietnam-unesco-1',
      image: null,
      affectedLocation: 'Vietnam'
    }
  ]
};
