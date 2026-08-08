const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  time: { type: String, required: true },
  activity: { type: String, required: true }, // e.g., 'Solang Valley'
  description: { type: String, default: "" },
  category: { type: String, default: "General" }, // Adventure, Food, etc.
  estimatedCost: { type: Number, default: 0 },
  duration: { type: String, default: "" },
  notes: { type: String, default: "" },
  suggestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['Suggested', 'Approved', 'Rejected'], default: 'Approved' },
  mapLocation: {
    lat: Number,
    lng: Number
  }
});

const daySchema = new mongoose.Schema({
  day: { type: Number, required: true },
  title: { type: String, default: "" },
  activities: [activitySchema]
});

const checklistItemSchema = new mongoose.Schema({
  text: { type: String, required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isCompleted: { type: Boolean, default: false }
});

const noteSchema = new mongoose.Schema({
  text: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

const groupTripSchema = new mongoose.Schema({
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: { type: String, required: true },
  placeId: { type: String, required: true },
  destination: { type: String, required: true },
  country: { type: String, default: "" },
  heroImage: { type: String, default: "" },
  startLocation: {
    lat: Number,
    lng: Number,
    name: String
  },
  destinationCoordinates: {
    lat: Number,
    lng: Number
  },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  daysCount: { type: Number, required: true },
  maxMembers: { type: Number, default: 10 },
  
  inviteCode: { type: String, unique: true },
  inviteEnabled: { type: Boolean, default: true },
  approvalRequired: { type: Boolean, default: false },

  estimatedBudget: { type: Number, default: 0 },
  budgetBreakdown: {
    accommodation: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    activities: { type: Number, default: 0 },
    miscellaneous: { type: Number, default: 0 }
  },

  travelPreferences: { type: [String], default: [] }, // Adventure, Relaxed, etc.
  
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupMember'
  }],

  days: [daySchema],
  checklist: [checklistItemSchema],
  sharedNotes: [noteSchema],
  
  status: {
    type: String,
    enum: ["upcoming", "active", "completed"],
    default: "upcoming"
  },
  
  meetupPoint: {
    name: String,
    lat: Number,
    lng: Number,
    time: Date,
    setBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    checkedIn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }
}, { timestamps: true });

const GroupTrip = mongoose.model('GroupTrip', groupTripSchema);
module.exports = GroupTrip;
