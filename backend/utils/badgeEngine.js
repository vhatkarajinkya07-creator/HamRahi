/**
 * Badge Calculation Engine
 * Computes badges dynamically based on user wishlist, trips, and reviews data.
 */
function calculateUserBadges(wishlist = [], trips = [], reviews = []) {
  const wishlistPlaceIds = new Set(wishlist.map((w) => (typeof w === 'string' ? w : w.placeId || w.id)));
  const tripPlaceIds = new Set(trips.map((t) => t.placeId));
  const allPlaceIds = new Set([...wishlistPlaceIds, ...tripPlaceIds]);

  const placeTags = {};
  wishlist.forEach((w) => {
    if (typeof w === 'object' && w.basicInfo?.tags) {
      placeTags[w.placeId || w.id] = w.basicInfo.tags.map((t) => t.toLowerCase());
    }
  });
  trips.forEach((t) => {
    if (!placeTags[t.placeId]) {
      placeTags[t.placeId] = [t.destination?.toLowerCase(), t.country?.toLowerCase()].filter(Boolean);
    }
  });

  const countByTag = (...patterns) => {
    let count = 0;
    allPlaceIds.forEach((placeId) => {
      const tags = placeTags[placeId] || [];
      if (patterns.some((p) => tags.some((tag) => tag.includes(p.toLowerCase())))) {
        count++;
      }
    });
    return count;
  };

  const beachCount = countByTag("beach", "island", "coast", "sea");
  const mountainCount = countByTag("mountain", "alpine", "hill", "peak", "trek");
  const cityCount = countByTag("city", "urban", "metro", "capital");
  const forestCount = countByTag("forest", "lake", "river", "waterfall", "park", "jungle");
  const snowCount = countByTag("snow", "winter", "glacier", "arctic");
  const cultureCount = countByTag("history", "religion", "temple", "spiritual", "culture", "heritage", "ancient");
  const wildlifeCount = countByTag("wildlife", "animal", "nature", "safari", "jungle");

  const totalDiaryLogs = trips.reduce((sum, t) => sum + (t.diary?.length || 0), 0);
  const completedTrips = trips.filter((t) => t.status === "completed").length;
  const activeTrips = trips.filter((t) => t.status === "active").length;
  const upcomingTrips = trips.filter((t) => t.status === "upcoming").length;
  const uniqueCountries = new Set(trips.map((t) => t.country).filter(Boolean)).size;
  const reviewsCount = reviews.length;

  const badgeDefinitions = [
    {
      id: "first-stamp",
      name: "First Stamp",
      description: "Complete your first trip",
      icon: "pi-check-circle",
      color: "text-teal-400 border-teal-400/30 bg-teal-400/10",
      unlocked: completedTrips >= 1,
      progress: `${completedTrips}/1`,
    },
    {
      id: "active-explorer",
      name: "Active Explorer",
      description: "Have at least 1 active trip",
      icon: "pi-play-circle",
      color: "text-red-400 border-red-400/30 bg-red-400/10",
      unlocked: activeTrips >= 1,
      progress: `${activeTrips}/1`,
    },
    {
      id: "globetrotter",
      name: "Globetrotter",
      description: `Plan ${trips.length}/3 trips`,
      icon: "pi-globe",
      color: "text-sky-400 border-sky-400/30 bg-sky-400/10",
      unlocked: trips.length >= 3,
      progress: `${trips.length}/3`,
    },
    {
      id: "world-traveler",
      name: "World Traveler",
      description: `Visit ${uniqueCountries}/3 different countries`,
      icon: "pi-map",
      color: "text-cyan-400 border-cyan-400/30 bg-cyan-400/10",
      unlocked: uniqueCountries >= 3,
      progress: `${uniqueCountries}/3`,
    },
    {
      id: "beach-bum",
      name: "Beach Bum",
      description: `Explore ${beachCount}/2 coastal or beach spots`,
      icon: "pi-sun",
      color: "text-amber-400 border-amber-400/30 bg-amber-400/10",
      unlocked: beachCount >= 2,
      progress: `${beachCount}/2`,
    },
    {
      id: "alpine-king",
      name: "Alpine King",
      description: `Explore ${mountainCount}/2 mountain destinations`,
      icon: "pi-compass",
      color: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
      unlocked: mountainCount >= 2,
      progress: `${mountainCount}/2`,
    },
    {
      id: "urban-legend",
      name: "Urban Legend",
      description: `Explore ${cityCount}/2 urban cities`,
      icon: "pi-building",
      color: "text-violet-400 border-violet-400/30 bg-violet-400/10",
      unlocked: cityCount >= 2,
      progress: `${cityCount}/2`,
    },
    {
      id: "culture-aficionado",
      name: "Culture Aficionado",
      description: `Explore ${cultureCount}/2 historic or spiritual spots`,
      icon: "pi-building-columns",
      color: "text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/10",
      unlocked: cultureCount >= 2,
      progress: `${cultureCount}/2`,
    },
    {
      id: "travel-writer",
      name: "Travel Writer",
      description: `Write ${totalDiaryLogs}/3 diary logs`,
      icon: "pi-pencil",
      color: "text-rose-400 border-rose-400/30 bg-rose-400/10",
      unlocked: totalDiaryLogs >= 3,
      progress: `${totalDiaryLogs}/3`,
    },
    {
      id: "top-reviewer",
      name: "Top Reviewer",
      description: `Publish ${reviewsCount}/2 destination reviews`,
      icon: "pi-star",
      color: "text-yellow-400 border-yellow-400/30 bg-yellow-400/10",
      unlocked: reviewsCount >= 2,
      progress: `${reviewsCount}/2`,
    }
  ];

  return badgeDefinitions;
}

module.exports = calculateUserBadges;
