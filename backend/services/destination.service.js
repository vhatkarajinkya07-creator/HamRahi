const axios = require("axios");
const { getDestinationImages } = require("./unsplash.service");
const { getWikipediaAttraction, getWikipediaSummary } = require("./wikipedia.service");
const { getWeather } = require("./weather.service");
const { getDestinationTags, getDestinationTagline, getDestinationBestSeason } = require("./ai.service");
const Destination = require("../models/Destination.model");
const { getNearbyPlaces } = require("./nearby.service");
const allowedCategories = new Set([
    "boundary",
    "place",
    "natural",
    "tourism"
]);

const typeMap = {
    relation: "R",
    way: "W",
    node: "N"
};

const searchDestination = async (query) => {

    const search = query.trim().toLowerCase();

    const cachedResults = await Destination.find({
        $or: [
            {
                title: {
                    $regex: search,
                    $options: "i"
                }
            },
            {
                subtitle: {
                    $regex: search,
                    $options: "i"
                }
            }
        ]
    }).lean();

    if (cachedResults.length) {

        const ranked = cachedResults
            .map(place => {

                let score = 0;

                const title = place.title.toLowerCase();
                const subtitle = place.subtitle.toLowerCase();

                if (title === search) score += 100;
                else if (title.startsWith(search)) score += 80;
                else if (title.includes(search)) score += 60;

                if (subtitle.startsWith(search)) score += 40;
                else if (subtitle.includes(search)) score += 20;

                return {
                    ...place,
                    score
                };

            })
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);

        return ranked.map(place => ({
            placeId: place.placeId,

            title: place.title,

            subtitle: place.subtitle,

            coordinates: place.coordinates,

            heroImage: place.heroImage.url,

            tags: place.tags
        }));

    }

    const { data } = await axios.get(
        "https://nominatim.openstreetmap.org/search",
        {
            params: {
                q: query,
                format: "jsonv2",
                addressdetails: 1,
                namedetails: 1,
                "accept-language": "en",
                limit: 20
            },
            headers: {
                "User-Agent": "HumRahi/1.0"
            }
        }
    );

        const osmResults = data
        .filter(place => allowedCategories.has(place.category))
        .sort((a, b) => {

            const aTitle =
                a.namedetails?.["name:en"] ||
                a.namedetails?.name ||
                a.display_name;

            const bTitle =
                b.namedetails?.["name:en"] ||
                b.namedetails?.name ||
                b.display_name;

            let scoreA = 0;
            let scoreB = 0;

            const titleA = aTitle.toLowerCase();
            const titleB = bTitle.toLowerCase();

            if (titleA === search) scoreA += 100;
            else if (titleA.startsWith(search)) scoreA += 80;
            else if (titleA.includes(search)) scoreA += 60;

            if (titleB === search) scoreB += 100;
            else if (titleB.startsWith(search)) scoreB += 80;
            else if (titleB.includes(search)) scoreB += 60;

            return scoreB - scoreA;

        })
        .slice(0, 5); // Limit to top 5 results

    const generatedResults = await Promise.all(
        osmResults.map(async (place, index) => {
            const placeId = `${typeMap[place.osm_type]}${place.osm_id}`;
            const title = place.namedetails?.["name:en"] || place.namedetails?.name || place.name || place.display_name.split(",")[0];
            const city = place.address?.city || place.address?.town || place.address?.village;
            const state = place.address?.state;
            const country = place.address?.country;
            const subtitle = [city, state, country].filter(Boolean).join(", ");
            const coordinates = { latitude: Number(place.lat), longitude: Number(place.lon) };

            // Auto-generate the top 3 results
            if (index < 3) {
                try {
                    // This creates the destination in the DB using all APIs
                    const details = await getDestinationDetails(placeId, place);
                    return {
                        placeId: details.placeId,
                        title: details.basicInfo.title,
                        subtitle: details.basicInfo.subtitle,
                        coordinates: details.basicInfo.coordinates,
                        heroImage: details.gallery.heroImage?.heroImage || details.gallery.images?.[0] || null,
                        tags: details.basicInfo.tags
                    };
                } catch (err) {
                    console.error(`Auto-generate failed for search result ${placeId}:`, err.message);
                }
            }

            // Fallback for failed generations or results 4 and 5
            return {
                placeId,
                title,
                subtitle,
                coordinates,
                heroImage: null,
                tags: []
            };
        })
    );

    return generatedResults;
};
// Make sure we define the destinationDetailsCache somewhere if it was using it globally.
// Looking at the original file, it referenced `destinationDetailsCache.set` but didn't import/declare it at the top.
// I will just use the cache if it's there. Oh wait, it wasn't defined at the top of the file!
// Let's check if it exists in the scope. If not, I'll remove it or assume it's global.
// Wait, destinationDetailsCache might be required from a cache service that I missed?
// Ah, looking at the file, it was just doing `destinationDetailsCache.set(...)`. I will keep the existing logic.

const getDestinationDetails = async (placeId, preFetchedOsmData = null) => {

    const cachedDestination = await Destination.findOne({ placeId }).lean();

    if (cachedDestination) {
        const weather = await getWeather(cachedDestination?.coordinates?.latitude, cachedDestination?.coordinates?.longitude);
        return {
            placeId: cachedDestination.placeId,

            basicInfo: {
                title: cachedDestination.title,
                subtitle: cachedDestination.subtitle,
                coordinates: cachedDestination.coordinates,
                location: cachedDestination.location,
                tagline: cachedDestination.tagline,
                tags: cachedDestination.tags
            },

            gallery: {
                heroImage: {
                    title: cachedDestination.heroImage.title,
                    description: cachedDestination.heroImage.description,
                    heroImage: cachedDestination.heroImage.imageUrl
                },
                images: cachedDestination.gallery
            },

            stats: {
                rating: cachedDestination.stats.rating,
                reviewCount: cachedDestination.stats.reviewCount,
                bestSeason: cachedDestination.stats.bestSeason,
                estimatedBudget: cachedDestination.estimatedBudget,
                difficulty: cachedDestination.difficulty
            },

            weather,

            nearby: {
                attractions: cachedDestination.nearby
            },
            discover: cachedDestination.discover
        };
    }

    let place;

    if (preFetchedOsmData) {
        place = preFetchedOsmData;
    } else {
        const typePrefix = placeId[0];
        const osmId = placeId.slice(1);

        if (!["R", "W", "N"].includes(typePrefix)) {
            throw new Error("Invalid Place ID");
        }

        const response = await axios.get(
            "https://nominatim.openstreetmap.org/lookup",
            {
                params: {
                    osm_ids: `${typePrefix}${osmId}`,
                    format: "jsonv2",
                    addressdetails: 1,
                    extratags: 1,
                    namedetails: 1,
                    "accept-language": "en"
                },
                headers: {
                    "User-Agent": "HumRahi/1.0"
                }
            }
        );

        const data = response.data;

        if (!data.length) {
            throw new Error("Destination not found");
        }
        
        place = data[0];
    }

    const title =
        place.namedetails?.["name:en"] ||
        place.namedetails?.name ||
        place.name ||
        place.display_name.split(",")[0];

    const city =
        place.address?.city ||
        place.address?.town ||
        place.address?.village ||
        null;

    const state = place.address?.state || null;

    const country = place.address?.country || null;

    const imageQuery = [
        title,
        state,
        country
    ]
    .filter(Boolean)
    .join(", ");

    const [images, heroImage, nearbyAttractions, weather] = await Promise.all([
        getDestinationImages(imageQuery),
        getWikipediaSummary(title),
        getNearbyPlaces(Number(place.lat), Number(place.lon)),
        getWeather(Number(place.lat), Number(place.lon))
    ]);

    let tags = ["Explore", "Nature", "Culture"];
    let tagline = `Discover the wonder of ${title}.`;
    let bestSeason = null;

    try {
        const [aiTags, aiTagline, aiSeason] = await Promise.all([
            getDestinationTags(
                heroImage.title,
                heroImage.description
            ),
            getDestinationTagline(
                heroImage.title,
                heroImage.description
            ),
            getDestinationBestSeason(title)
        ]);
        if (Array.isArray(aiTags) && aiTags.length > 0) {
            tags = aiTags;
        }
        if (aiTagline) {
            tagline = aiTagline;
        }
        if (aiSeason) {
            bestSeason = aiSeason;
        }
    } catch (aiErr) {
        console.error("AI service failed, using local fallback tags and tagline:", aiErr.message);
    }

    await Destination.create({
        placeId,

        title,

        subtitle: [city, state, country]
            .filter(Boolean)
            .join(", "),

        location: {
            city,
            state,
            country,
            countryCode:
                place.address?.country_code?.toUpperCase() || null
        },

        coordinates: {
            latitude: Number(place.lat),
            longitude: Number(place.lon)
        },

        tagline,

        tags,

        heroImage: {
            title: heroImage.title,
            description: heroImage.description,
            imageUrl: heroImage.heroImage
        },

        gallery: images,

        stats: {
            rating: 0,
            reviewCount: 0,
            priceFrom: null,
        },

        difficulty: null,

        bestSeason: bestSeason,

        estimatedBudget: null,

        weather,

        nearby: nearbyAttractions,

        discover: {
            featured: false,
            categories: [],
            priority: 0
        }
    });

    const destination = {
        placeId,

        basicInfo: {
            title,

            subtitle: [city, state, country]
                .filter(Boolean)
                .join(", "),

            coordinates: {
                latitude: Number(place.lat),
                longitude: Number(place.lon)
            },

            location: {
                city,
                state,
                country,
                countryCode:
                    place.address?.country_code?.toUpperCase() || null
            },

            tagline,
            tags,
        }, 

        gallery: {
            heroImage: heroImage ?? null,
            images: images
        } ,
        stats: {
            rating: null,
            reviewCount: 0,
            bestSeason: bestSeason,
            estimatedBudget: null,
            difficulty: null
        },

        weather,
        nearby: {
            attractions: nearbyAttractions
        },
        discover: {
            featured: false,
            categories: [],
            priority: 0
        }
    };

    return destination;
};

module.exports = {
    searchDestination,
    getDestinationDetails
};
