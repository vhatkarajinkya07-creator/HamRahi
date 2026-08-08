const express = require('express');
const router = express.Router();
const authorise = require('../middlewares/auth.middleware');
const organiseTripController = require('../controllers/organiseTrip.controller');

// Trip CRUD
router.get('/', organiseTripController.getPublicTrips);
router.get('/:id', organiseTripController.getTripDetails);
router.post('/', authorise, organiseTripController.createTrip);

// Itinerary
router.post('/:id/itinerary/generate', authorise, organiseTripController.generateTripItinerary);
router.patch('/:id/itinerary/lock', authorise, organiseTripController.lockItinerary);

// Join Requests
router.post('/:id/request', authorise, organiseTripController.submitJoinRequest);
router.get('/organizer/requests', authorise, organiseTripController.getOrganizerRequests);
router.patch('/request/:id/status', authorise, organiseTripController.updateRequestStatus);

// Discussion
router.post('/:id/discussion', authorise, organiseTripController.addDiscussionMessage);
router.get('/:id/discussion', authorise, organiseTripController.getDiscussions);

module.exports = router;
