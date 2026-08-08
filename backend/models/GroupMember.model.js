const mongoose = require('mongoose');

const groupMemberSchema = new mongoose.Schema({
  groupTrip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupTrip',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['Organizer', 'Co-organizer', 'Member'],
    default: 'Member'
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  
  // Privacy / Location Sharing
  locationSharingEnabled: {
    type: Boolean,
    default: false
  },
  lastLocation: {
    lat: Number,
    lng: Number
  },
  lastLocationUpdatedAt: {
    type: Date
  },

  // Budgeting/Expenses
  amountPaid: {
    type: Number,
    default: 0
  },
  amountOwed: {
    type: Number,
    default: 0
  },

  // Optional individual preferences for this trip
  preferences: {
    type: [String],
    default: []
  },

  // Organizer assigned tags/roles (e.g., Driver, Photographer)
  tags: {
    type: [String],
    default: []
  }
}, { timestamps: true });

// Prevent a user from joining the same group trip multiple times
groupMemberSchema.index({ groupTrip: 1, user: 1 }, { unique: true });

const GroupMember = mongoose.model('GroupMember', groupMemberSchema);
module.exports = GroupMember;
