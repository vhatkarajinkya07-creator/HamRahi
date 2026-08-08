const express = require('express');
const auth = require('../middlewares/auth.middleware');
const {
  createGroupTrip,
  getGroupTrips,
  getGroupTripById,
  joinWithInviteCode,
  updateLocation,
  addExpense,
  addPoll,
  votePoll,
  addItineraryActivity,
  getInviteDetails,
  updateGroupTrip,
  updateMemberTags,
  settleExpenses
} = require('../controllers/groupTrip.controller');

const router = express.Router();

// Base routes
router.post('/', auth, createGroupTrip);
router.get('/', auth, getGroupTrips);
router.get('/:id', auth, getGroupTripById);
router.put('/:id', auth, updateGroupTrip);

// Invite routes
router.get('/invite/:inviteCode', auth, getInviteDetails);
router.post('/join', auth, joinWithInviteCode);

// Members
router.put('/:id/members/:memberId/tags', auth, updateMemberTags);

// Location
router.post('/:id/location', auth, updateLocation);

// Expenses
router.post('/:id/expenses', auth, addExpense);
router.post('/:id/settle', auth, settleExpenses);

// Polls
router.post('/:id/polls', auth, addPoll);
router.post('/:id/polls/:pollId/vote', auth, votePoll);

// Itinerary
router.post('/:id/itinerary', auth, addItineraryActivity);

module.exports = router;
