const mongoose = require('mongoose');

const organiseTripMemberSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OrganiseTrip',
    required: true
  },
  role: {
    type: String,
    enum: ['organizer', 'member'],
    default: 'member'
  }
}, { timestamps: true });

const OrganiseTripMember = mongoose.model('OrganiseTripMember', organiseTripMemberSchema);
module.exports = OrganiseTripMember;
