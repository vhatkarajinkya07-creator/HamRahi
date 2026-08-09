const User = require('../models/user.model');
const Trip = require('../models/Trip.model');
const Destination = require('../models/Destination.model');
const logger = require('../utils/logger');

// Get basic platform stats
const getStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalTrips = await Trip.countDocuments();
        const totalPosts = await CommunityPost.countDocuments();
        const totalDestinations = await Destination.countDocuments();
        
        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                totalTrips,
                totalPosts,
                totalDestinations
            }
        });
    } catch (error) {
        logger.error(`Admin Stats Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching stats" });
    }
};

// Get recent users
const getRecentUsers = async (req, res) => {
    try {
        const users = await User.find({}, '-password').sort({ createdAt: -1 }).limit(10);
        res.status(200).json({
            success: true,
            data: users
        });
    } catch (error) {
        logger.error(`Admin Users Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching users" });
    }
};

const CommunityPost = require('../models/CommunityPost.model');

// ... existing code ...

const toggleBanUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        user.isBanned = !user.isBanned;
        await user.save();
        
        res.status(200).json({ success: true, message: `User ${user.isBanned ? 'banned' : 'unbanned'}`, data: user });
    } catch (error) {
        logger.error(`Admin Ban Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error toggling ban status" });
    }
};

const toggleAdminRole = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        user.isAdmin = !user.isAdmin;
        await user.save();
        
        res.status(200).json({ success: true, message: `User ${user.isAdmin ? 'promoted to' : 'demoted from'} admin`, data: user });
    } catch (error) {
        logger.error(`Admin Role Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error toggling admin role" });
    }
};

const deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        res.status(200).json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        logger.error(`Admin Delete User Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error deleting user" });
    }
};

const getRecentPosts = async (req, res) => {
    try {
        const posts = await CommunityPost.find({}).populate('author', 'name email').sort({ createdAt: -1 }).limit(20);
        res.status(200).json({ success: true, data: posts });
    } catch (error) {
        logger.error(`Admin Posts Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching posts" });
    }
};

const deletePost = async (req, res) => {
    try {
        const post = await CommunityPost.findByIdAndDelete(req.params.id);
        if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
        
        res.status(200).json({ success: true, message: 'Post deleted successfully' });
    } catch (error) {
        logger.error(`Admin Delete Post Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error deleting post" });
    }
};

// Phase 3 Features

const getDestinations = async (req, res) => {
    try {
        const destinations = await Destination.find({}).sort({ title: 1 });
        res.status(200).json({ success: true, data: destinations });
    } catch (error) {
        logger.error(`Admin Destinations Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching destinations" });
    }
};

const toggleFeaturedDestination = async (req, res) => {
    try {
        const dest = await Destination.findById(req.params.id);
        if (!dest) return res.status(404).json({ success: false, message: 'Destination not found' });
        
        dest.discover = dest.discover || {};
        dest.discover.featured = !dest.discover.featured;
        await dest.save();
        
        res.status(200).json({ success: true, message: `Destination ${dest.discover.featured ? 'featured' : 'unfeatured'}`, data: dest });
    } catch (error) {
        logger.error(`Admin Toggle Feature Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error toggling destination feature" });
    }
};

const getAllTrips = async (req, res) => {
    try {
        const trips = await Trip.find({}).populate('user', 'name email').sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: trips });
    } catch (error) {
        logger.error(`Admin Trips Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching trips" });
    }
};

const getAnalytics = async (req, res) => {
    try {
        // Group trips by status
        const tripsByStatus = await Trip.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        const chartData = {
            upcoming: tripsByStatus.find(t => t._id === 'upcoming')?.count || 0,
            active: tripsByStatus.find(t => t._id === 'active')?.count || 0,
            completed: tripsByStatus.find(t => t._id === 'completed')?.count || 0,
        };

        res.status(200).json({ success: true, data: chartData });
    } catch (error) {
        logger.error(`Admin Analytics Error: ${error.message}`);
        res.status(500).json({ success: false, message: "Error fetching analytics" });
    }
};

module.exports = {
    getStats,
    getRecentUsers,
    toggleBanUser,
    toggleAdminRole,
    deleteUser,
    getRecentPosts,
    deletePost,
    getDestinations,
    toggleFeaturedDestination,
    getAllTrips,
    getAnalytics
};
