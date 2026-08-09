const Destination = require("../models/Destination.model");

const getTrendingDestinations = async (page = 1, limit = 10) => {

    let places = await Destination.find({
        "discover.featured": true
    })
        .sort({
            "discover.priority": -1
        })
        .select("-_id -__v")
        .lean();

    // If no featured places found in database, fetch all available destinations
    if (!places.length) {
        places = await Destination.find({})
            .sort({
                "discover.priority": -1,
                _id: -1
            })
            .select("-_id -__v")
            .lean();
    }

    // Group by category (tags[0])
    const buckets = {};

    places.forEach(place => {

        const category = place.tags?.[0] || "Other";

        if (!buckets[category]) {
            buckets[category] = [];
        }

        buckets[category].push(place);
    });

    // Each bucket is already priority-sorted (inherited from the query sort)
    const categories = Object.keys(buckets);

    const result = [];

    let index = 0;
    const maxItems = 200; // Generate up to 200 in memory to paginate over

    // Round-robin across categories
    while (result.length < maxItems && categories.some(cat => buckets[cat].length > index)) {
        for (const category of categories) {
            if (result.length >= maxItems) break;
            const place = buckets[category][index];
            if (place) {
                result.push(place);
            }
        }
        index++;
    }

    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    
    return {
        data: result.slice(startIndex, endIndex),
        hasMore: endIndex < result.length
    };
};

const getRecommendedDestinations = async (wishlist = [], page = 1, limit = 10) => {

    if (!wishlist.length) {
        return getTrendingDestinations(page, limit);
    }

    const wishlistDestinations = await Destination.find({
        placeId: { $in: wishlist }
    })
        .select("tags location.country location.state")
        .lean();

    const tagFrequency = {};

    const countries = new Set();
    const states = new Set();

    wishlistDestinations.forEach(place => {

        place.tags.forEach(tag => {
            tagFrequency[tag] = (tagFrequency[tag] || 0) + 1;
        });

        if (place.location?.country) {
            countries.add(place.location.country);
        }

        if (place.location?.state) {
            states.add(place.location.state);
        }
    });

    const topTags = Object.entries(tagFrequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag]) => tag);

    const candidates = await Destination.find({
        placeId: {
            $nin: wishlist
        }
    })
        .select("-_id -__v")
        .lean();

    const scored = candidates.map(place => {

        let score = 0;

        // Tag score
        place.tags.forEach(tag => {
            if (topTags.includes(tag)) {
                score += 3;
            }
        });

        // Same country
        if (countries.has(place.location.country)) {
            score += 2;
        }

        // Same state
        if (
            place.location.state &&
            states.has(place.location.state)
        ) {
            score += 1;
        }

        // Featured destinations get a small boost
        if (place.discover?.featured) {
            score += 1;
        }

        return {
            ...place,
            score
        };
    });

    // Group scored candidates by category before sorting,
    // so recommendations don't collapse into one dominant category
    const scoredBuckets = {};

    scored.forEach(place => {

        const category = place.tags?.[0] || "Other";

        if (!scoredBuckets[category]) {
            scoredBuckets[category] = [];
        }

        scoredBuckets[category].push(place);
    });

    Object.values(scoredBuckets).forEach(bucket => {
        bucket.sort((a, b) => b.score - a.score);
    });

    const scoredCategories = Object.keys(scoredBuckets);

    const recommended = [];
    const maxRecommended = 100;
    let sIndex = 0;

    while (recommended.length < maxRecommended && scoredCategories.some(cat => scoredBuckets[cat].length > sIndex)) {
        for (const category of scoredCategories) {
            if (recommended.length >= maxRecommended) break;
            const place = scoredBuckets[category][sIndex];
            if (place && place.score > 0) {
                recommended.push(place);
            }
        }
        sIndex++;
    }

    const recommendedIds = new Set(
        recommended.map(place => place.placeId)
    );

    const trendingPool = candidates.filter(place =>
        place.discover?.featured &&
        !recommendedIds.has(place.placeId)
    );

    const trendingBuckets = {};

    trendingPool.forEach(place => {

        const category = place.tags?.[0] || "Other";

        if (!trendingBuckets[category]) {
            trendingBuckets[category] = [];
        }

        trendingBuckets[category].push(place);
    });

    Object.values(trendingBuckets).forEach(bucket => {
        bucket.sort(
            (a, b) =>
                (b.discover?.priority || 0) -
                (a.discover?.priority || 0)
        );
    });

    const trendingCategories = Object.keys(trendingBuckets);

    const trending = [];
    const maxTrendingFill = 100;
    let tIndex = 0;

    while (trending.length < maxTrendingFill && trendingCategories.some(cat => trendingBuckets[cat].length > tIndex)) {
        for (const category of trendingCategories) {
            if (trending.length >= maxTrendingFill) break;
            const place = trendingBuckets[category][tIndex];
            if (place) {
                trending.push(place);
            }
        }
        tIndex++;
    }

    const result = [...recommended, ...trending];

    // Seeded random approach doesn't work well with pagination if we scramble everything.
    // Instead, we only scramble the final result set up to max items before slicing, 
    // but honestly for pagination it's better to NOT random shuffle the full list every time,
    // otherwise pages will have duplicates.
    // So we will omit the random shuffle here to keep pagination stable.

    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    
    return {
        data: result.slice(startIndex, endIndex),
        hasMore: endIndex < result.length
    };
};

const getSuggestionsByTag = async (tag, limit = 40) => {

    const places = await Destination
        .find({
                tags: { $regex: new RegExp(`^${tag}$`, "i") }
            })
        .sort({
            "discover.priority": -1
        })
        .select("-_id -__v")
        .lean();

    const buckets = {};

    places.forEach(place => {

        const country = place.location?.country || "Other";

        if (!buckets[country]) {
            buckets[country] = [];
        }

        buckets[country].push(place);
    });

    const countries = Object.keys(buckets);

    const result = [];

    let index = 0;

    while (result.length < limit && countries.some(c => buckets[c].length > index)) {

        for (const country of countries) {

            if (result.length >= limit) {
                break;
            }

            const place = buckets[country][index];

            if (place) {
                result.push(place);
            }
        }

        index++;
    }

    return result;
};

module.exports = {
    getTrendingDestinations,
    getRecommendedDestinations,
    getSuggestionsByTag
};