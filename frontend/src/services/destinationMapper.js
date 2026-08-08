import { destinations as fallbackDestinations } from "../data/destinations";

const themes = ["beach", "mountain", "urban", "desert", "forest", "snow"];

export function isBackendPlaceId(value) {
  return /^[RWN]\d+$/.test(String(value || ""));
}

const themeImages = {
  beach: {
    hero: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=800&q=80",
    ],
  },
  mountain: {
    hero: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80",
    ],
  },
  desert: {
    hero: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
    ],
  },
  forest: {
    hero: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=800&q=80",
    ],
  },
  snow: {
    hero: "https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1517299321609-52687d1bc55a?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1483921020237-2ff51e8e4b22?auto=format&fit=crop&w=800&q=80",
    ],
  },
  urban: {
    hero: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1600&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=800&q=80",
    ],
  },
};

function pickTheme(tags = [], title = "") {
  const text = [...tags, title].join(" ").toLowerCase();

  if (/beach|island|coast|ocean|sea/.test(text)) return "beach";
  if (/mountain|hiking|trek|snow|alps|peak/.test(text)) return "mountain";
  if (/desert|dune|safari/.test(text)) return "desert";
  if (/forest|jungle|wildlife/.test(text)) return "forest";
  if (/ice|glacier|winter/.test(text)) return "snow";
  if (/city|shopping|nightlife|museum|architecture/.test(text)) return "urban";

  return themes[Math.abs(title.length) % themes.length];
}

function getThemeFallbackImages(title = "", tags = []) {
  const category = pickTheme(tags, title);
  return themeImages[category] || themeImages.urban;
}

export function mapDestinationSummary(destination) {
  const placeId = destination.placeId || destination.id;
  const title = destination.title || destination.name || "Unknown destination";
  const subtitle = destination.subtitle || destination.country || "Explore";
  const coordinates = destination.coordinates || {};
  const tags = destination.tags || [destination.category, destination.type].filter(Boolean);
  const fallback = fallbackDestinations.find(
    (item) =>
      item.id === placeId ||
      item.name.toLowerCase() === title.toLowerCase() ||
      item.country.toLowerCase() === subtitle.toLowerCase(),
  );

  const existingHero =
    typeof destination.heroImage === "string"
      ? destination.heroImage
      : destination.heroImage?.url || destination.heroImage?.imageUrl;

  const existingGallery =
    Array.isArray(destination.gallery) && destination.gallery.length
      ? destination.gallery.map((g) => (typeof g === "string" ? g : g.imageUrl || g.thumbnail)).filter(Boolean)
      : null;

  const themeFallback = getThemeFallbackImages(title, tags);

  return {
    ...(fallback || {}),
    id: placeId,
    placeId,
    name: title,
    country: subtitle,
    tagline: destination.tagline || fallback?.tagline || `Discover ${title} with HumRahi.`,
    description:
      destination.description ||
      fallback?.description ||
      `${title} brings culture, food, weather, nearby places, and trip planning into one simple view.`,
    rating: destination.stats?.reviewCount > 0 ? destination.stats.rating : "New",
    reviews: destination.stats?.reviewCount || 0,
    lat: Number(coordinates.latitude ?? fallback?.lat ?? 0),
    lon: Number(coordinates.longitude ?? fallback?.lon ?? 0),
    themeCategory: fallback?.themeCategory || pickTheme(tags, title),
    tags: tags.length ? tags : fallback?.tags || ["Explore", "Culture", "Travel"],
    heroImage: existingHero || fallback?.heroImage || themeFallback.hero,
    gallery: existingGallery || fallback?.gallery || themeFallback.gallery,
    priceFrom: fallback?.priceFrom || 720,
    bestSeason: destination.bestSeason || destination.stats?.bestSeason || fallback?.bestSeason || "All year",
  };
}

export function mapDestinationDetails(destination) {
  const basic = destination.basicInfo || {};
  const gallery = destination.gallery || {};
  const hero = gallery.heroImage || {};
  const images = gallery.images || [];
  const stats = destination.stats || {};
  const weather = destination.weather || {};
  const summary = mapDestinationSummary({
    placeId: destination.placeId,
    title: basic.title,
    subtitle: basic.subtitle || basic.location?.country,
    coordinates: basic.coordinates,
    tags: basic.tags,
    tagline: basic.tagline,
    description: hero.description,
    heroImage: hero.heroImage || destination.heroImage,
    gallery: images.length ? images : destination.gallery,
    bestSeason: stats.bestSeason || destination.bestSeason
  });

  return {
    ...summary,
    country: basic.location?.country || summary.country || basic.subtitle,
    tagline: basic.tagline || summary.tagline,
    description: hero.description || summary.description,
    rating: stats.reviewCount > 0 ? stats.rating : summary.rating,
    reviews: stats.reviewCount || summary.reviews,
    tags: basic.tags?.length ? basic.tags : summary.tags,
    heroImage: hero.heroImage || summary.heroImage,
    gallery: images.length
      ? images.map((image) => (typeof image === "string" ? image : image.imageUrl || image.thumbnail)).filter(Boolean)
      : summary.gallery,
    weather,
    nearby: destination.nearby?.attractions || destination.nearby || [],
    raw: destination,
  };
}
