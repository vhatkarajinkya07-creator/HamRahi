const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth.middleware');
const adminAuthMiddleware = require('../middlewares/adminAuth.middleware');
const { 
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
} = require('../controllers/admin.controller');

// Protect all admin routes with auth AND admin check
router.use(authMiddleware, adminAuthMiddleware);

// Stats & Users
router.get('/stats', getStats);
router.get('/users/recent', getRecentUsers);

// User Moderation
router.put('/users/:id/ban', toggleBanUser);
router.put('/users/:id/admin', toggleAdminRole);
router.delete('/users/:id', deleteUser);

// Content Moderation (Community Posts)
router.get('/posts', getRecentPosts);
router.delete('/posts/:id', deletePost);

// Analytics
router.get('/analytics', getAnalytics);

// Destinations Curation
router.get('/destinations', getDestinations);
router.put('/destinations/:id/feature', toggleFeaturedDestination);

// Trips Oversight
router.get('/trips', getAllTrips);

module.exports = router;
