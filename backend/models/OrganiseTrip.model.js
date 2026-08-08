const mongoose = require('mongoose');

const itineraryDaySchema = new mongoose.Schema({
  day: { type: String }, // e.g. "Day 1 (Arrival)"
  title: { type: String, default: "" },
  activities: [{
    time: { type: String },
    activity: { type: String },
    description: { type: String }
  }]
});

const itinerarySchema = new mongoose.Schema({
  destination: { type: String, default: "" },
  destinationCoordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  tripSummary: { type: String, default: "" },
  estimatedBudget: { type: String, default: "" },
  bestTimeToVisit: { type: String, default: "" },
  packingEssentials: [{ type: String }],
  localTips: [{ type: String }],
  days: [itineraryDaySchema]
});

const organiseTripSchema = new mongoose.Schema({
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Step 1: Basics
  title: { type: String, required: true },
  description: { type: String, required: true },
  coverImage: { 
    url: { type: String, default: "" },
    publicId: { type: String, default: "" }
  },
  galleryImages: [{
    url: { type: String },
    publicId: { type: String }
  }],
  // Step 2: Routing
  startingPoint: { type: String, required: true },
  destination: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Destination',
    default: null // Optional if custom
  },
  customDestinationName: { type: String, default: "" }, // If not using DB destination
  intermediateStops: [{ type: String }],
  departureDate: { type: Date, required: true },
  returnDate: { type: Date, required: true },
  duration: { type: String, required: true }, // e.g., "6 Days"
  
  // Step 3: Details
  budget: { type: Number, required: true },
  budgetPerPerson: { type: Number, required: true },
  transportMode: { type: String, enum: ['Bus', 'Train', 'Bike', 'Car', 'Flight', 'Mixed'], required: true },
  accommodationType: { type: String },
  foodPreference: { type: String },
  difficulty: { type: String, enum: ['Easy', 'Moderate', 'Hard'], required: true },
  maxPeople: { type: Number, required: true },
  minPeopleRequired: { type: Number, default: 1 },
  joinedMembersCount: { type: Number, default: 0 },
  
  // Preferences
  genderPreference: { type: String, default: "Any" },
  agePreference: { type: String, default: "Any" },
  tags: [{ type: String }],
  
  // Verification details used during creation
  organizerVerification: {
    emergencyContact: { type: String },
    organizerEmail: { type: String },
    idVerificationStatus: { type: Boolean, default: false }
  },

  // AI Itinerary
  aiItinerary: {
    type: itinerarySchema,
    default: null
  },
  isItineraryLocked: { type: Boolean, default: false },
  
  // Status
  status: {
    type: String,
    enum: ['upcoming', 'active', 'completed', 'cancelled'],
    default: 'upcoming'
  }
}, { timestamps: true });

// Text indices for searching
organiseTripSchema.index({ 
  title: 'text', 
  customDestinationName: 'text', 
  tags: 'text',
  startingPoint: 'text'
});

const OrganiseTrip = mongoose.model('OrganiseTrip', organiseTripSchema);
module.exports = OrganiseTrip;
