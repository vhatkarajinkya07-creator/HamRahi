const mongoose = require('mongoose');

const pollOptionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true
  },
  placeId: {
    type: String // Optional, if the option is tied to a discovered place
  },
  votes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
});

const groupPollSchema = new mongoose.Schema({
  groupTrip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupTrip',
    required: true
  },
  question: {
    type: String,
    required: true
  },
  options: [pollOptionSchema],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deadline: {
    type: Date
  },
  status: {
    type: String,
    enum: ['Open', 'Closed'],
    default: 'Open'
  },
  multipleChoice: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

const GroupPoll = mongoose.model('GroupPoll', groupPollSchema);
module.exports = GroupPoll;
