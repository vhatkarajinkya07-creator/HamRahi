const User = require('../models/user.model');

const adminAuthMiddleware = async (req, res, next) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const user = await User.findById(req.user.id);

        if (!user || !user.isAdmin) {
            return res.status(403).json({ message: "Forbidden: Admin access required" });
        }

        req.adminUser = user; // attach the full user object if needed
        next();
    } catch (error) {
        return res.status(500).json({ message: "Internal Server Error in admin verification" });
    }
};

module.exports = adminAuthMiddleware;
