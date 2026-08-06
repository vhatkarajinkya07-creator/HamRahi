const {
    getTrendingDestinations,
    getRecommendedDestinations
} = require("../../services/discover.service");

const getDiscover = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        let result;

        if (!req.user || !req.user.id) {
            result = await getTrendingDestinations(page, limit);
        } else {
            result = await getRecommendedDestinations(req.user.wishlist, page, limit);
        }

        return res.status(200).json(result);

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Failed to fetch discover feed"
        });

    }
};

module.exports = getDiscover;