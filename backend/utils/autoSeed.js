const Destination = require("../models/Destination.model");

const initialDestinations = [
  {
    placeId: "bali",
    title: "Bali",
    subtitle: "Indonesia",
    tagline: "Island of a thousand temples",
    location: { city: "Denpasar", state: "Bali", country: "Indonesia", countryCode: "ID" },
    coordinates: { latitude: -8.4095, longitude: 115.1889 },
    tags: ["Beaches", "Temples", "Surfing", "Rice Terraces", "Honeymoon"],
    heroImage: {
      title: "Bali, Indonesia",
      description: "Emerald rice terraces, cliffside temples, and reef-lined coasts — Bali blends spiritual calm with barefoot adventure at every turn.",
      imageUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80" },
      { id: "2", imageUrl: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&w=800&q=80" },
      { id: "3", imageUrl: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.8, reviewCount: 12840 },
    bestSeason: "Apr — Oct",
    difficulty: "Easy",
    estimatedBudget: "Mid-range",
    discover: { featured: true, priority: 95 }
  },
  {
    placeId: "swiss-alps",
    title: "Swiss Alps",
    subtitle: "Switzerland",
    tagline: "Peaks that touch the clouds",
    location: { city: "Interlaken", state: "Bern", country: "Switzerland", countryCode: "CH" },
    coordinates: { latitude: 46.5588, longitude: 8.0 },
    tags: ["Mountains", "Hiking", "Skiing", "Scenic Drives", "Luxury"],
    heroImage: {
      title: "Swiss Alps, Switzerland",
      description: "Glacier trains, alpine lakes, and villages frozen in postcard time.",
      imageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80" },
      { id: "2", imageUrl: "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.9, reviewCount: 9310 },
    bestSeason: "Dec — Mar, Jun — Sep",
    difficulty: "Moderate",
    estimatedBudget: "Luxury",
    discover: { featured: true, priority: 90 }
  },
  {
    placeId: "tokyo",
    title: "Tokyo",
    subtitle: "Japan",
    tagline: "Neon nights, ancient mornings",
    location: { city: "Tokyo", state: "Tokyo", country: "Japan", countryCode: "JP" },
    coordinates: { latitude: 35.6762, longitude: 139.6503 },
    tags: ["Cities", "Nightlife", "Street Food", "Shopping", "Architecture"],
    heroImage: {
      title: "Tokyo, Japan",
      description: "Shrines tucked between skyscrapers, bullet trains, and legendary food scenes.",
      imageUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.9, reviewCount: 21040 },
    bestSeason: "Mar — May, Sep — Nov",
    difficulty: "Easy",
    estimatedBudget: "Mid-range",
    discover: { featured: true, priority: 92 }
  },
  {
    placeId: "paris",
    title: "Paris",
    subtitle: "France",
    tagline: "A love letter to slow mornings",
    location: { city: "Paris", state: "Île-de-France", country: "France", countryCode: "FR" },
    coordinates: { latitude: 48.8566, longitude: 2.3522 },
    tags: ["Museums", "Architecture", "Cafes", "Romance", "Culture"],
    heroImage: {
      title: "Paris, France",
      description: "Riverside walks, cafés, art museums, and timeless architecture.",
      imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1509299349698-dd22323b5963?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.8, reviewCount: 26720 },
    bestSeason: "Apr — Jun, Sep — Nov",
    difficulty: "Easy",
    estimatedBudget: "Mid-range",
    discover: { featured: true, priority: 88 }
  },
  {
    placeId: "iceland",
    title: "Iceland",
    subtitle: "Iceland",
    tagline: "Fire, ice, and dancing skies",
    location: { city: "Reykjavik", state: "Capital", country: "Iceland", countryCode: "IS" },
    coordinates: { latitude: 64.9631, longitude: -19.0208 },
    tags: ["Aurora", "Glaciers", "Volcanoes", "Hot Springs", "Road Trips"],
    heroImage: {
      title: "Iceland",
      description: "Black sand beaches, active volcanoes, and the Northern Lights overhead.",
      imageUrl: "https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1529963183134-61a90db47eaf?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.9, reviewCount: 7890 },
    bestSeason: "Sep — Mar (Aurora), Jun — Aug (Midnight Sun)",
    difficulty: "Moderate",
    estimatedBudget: "Luxury",
    discover: { featured: true, priority: 85 }
  },
  {
    placeId: "kyoto",
    title: "Kyoto",
    subtitle: "Japan",
    tagline: "Where traditions breathe",
    location: { city: "Kyoto", state: "Kansai", country: "Japan", countryCode: "JP" },
    coordinates: { latitude: 35.0116, longitude: 135.7681 },
    tags: ["Temples", "Gardens", "Tradition", "Cherry Blossoms", "Culture"],
    heroImage: {
      title: "Kyoto, Japan",
      description: "Bamboo groves, thousands of vermilion torii gates, and quiet teahouses.",
      imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80"
    },
    gallery: [
      { id: "1", imageUrl: "https://images.unsplash.com/photo-1492571350019-22de08371fd3?auto=format&fit=crop&w=800&q=80" }
    ],
    stats: { rating: 4.9, reviewCount: 15400 },
    bestSeason: "Mar — May, Oct — Nov",
    difficulty: "Easy",
    estimatedBudget: "Mid-range",
    discover: { featured: true, priority: 87 }
  }
];

async function autoSeedDestinations() {
  try {
    const count = await Destination.countDocuments();
    if (count === 0) {
      console.log("Database empty. Auto-seeding initial destinations...");
      await Destination.insertMany(initialDestinations);
      console.log("Successfully auto-seeded initial destinations into MongoDB.");
    }
  } catch (err) {
    console.error("Auto-seed error:", err.message);
  }
}

module.exports = autoSeedDestinations;
