const jwt = require("jsonwebtoken");

const authMiddleware = async (req, res, next) => {
    try {

        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const User = require('../models/user.model');
        const user = await User.findById(decoded.id || decoded._id);
        
        if (user && user.isBanned) {
            return res.status(403).json({
                message: "Your account has been banned. Please contact support."
            });
        }

        req.user = decoded;

        next();

    } catch (err) {

        return res.status(401).json({
            message: "Unauthorized"
        });

    }
};

module.exports = authMiddleware;