const express = require('express');
const router = express.Router();
const travelNewsController = require('../controllers/travelNews.controller');

// GET /api/travel-news
router.get('/', travelNewsController.getTravelNews);

module.exports = router;
