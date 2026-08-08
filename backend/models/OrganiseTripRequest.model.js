const mongoose = require('mongoose');

const organiseTripRequestSchema = new mongoose.Schema({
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
  
  // Application details
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, required: true },
  age: { type: Number, required: true },
  gender: { type: String, required: true },
  emergencyContact: { type: String, required: true },
  
  reasonForJoining: { type: String, required: true },
  travelExperience: { type: String, required: true },
  
  // Optionals
  instagram: { type: String, default: "" },
  linkedin: { type: String, default: "" },
  medicalConditions: { type: String, default: "" },
  
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true });

const OrganiseTripRequest = mongoose.model('OrganiseTripRequest', organiseTripRequestSchema);
module.exports = OrganiseTripRequest;
