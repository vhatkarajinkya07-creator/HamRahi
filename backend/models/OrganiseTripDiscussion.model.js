const mongoose = require('mongoose');

const organiseTripDiscussionSchema = new mongoose.Schema({
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OrganiseTrip',
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  channel: {
    type: String,
    enum: ['general', 'questions', 'announcements'],
    default: 'general'
  },
  content: {
    type: String,
    required: true
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  // For threaded replies
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OrganiseTripDiscussion',
    default: null
  }
}, { timestamps: true });

const OrganiseTripDiscussion = mongoose.model('OrganiseTripDiscussion', organiseTripDiscussionSchema);
module.exports = OrganiseTripDiscussion;
