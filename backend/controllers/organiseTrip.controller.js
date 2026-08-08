const OrganiseTrip = require('../models/OrganiseTrip.model');
const OrganiseTripRequest = require('../models/OrganiseTripRequest.model');
const OrganiseTripMember = require('../models/OrganiseTripMember.model');
const OrganiseTripDiscussion = require('../models/OrganiseTripDiscussion.model');
const { generateItinerary } = require('../services/itinerary.service');

// --- TRIP CRUD ---

exports.createTrip = async (req, res) => {
    try {
        const tripData = { ...req.body, organizer: req.user._id };
        const newTrip = new OrganiseTrip(tripData);
        await newTrip.save();
        
        // Add organizer as a member automatically
        await OrganiseTripMember.create({
            user: req.user._id,
            trip: newTrip._id,
            role: 'organizer'
        });

        res.status(201).json(newTrip);
    } catch (err) {
        console.error("Create Trip Error:", err);
        res.status(500).json({ message: "Failed to create trip" });
    }
};

exports.getPublicTrips = async (req, res) => {
    try {
        const { destination, budget, duration, minSeats, page = 1, limit = 10 } = req.query;
        let query = { status: 'upcoming' };

        if (destination) {
            query.$text = { $search: destination };
        }
        if (budget) {
            query.budgetPerPerson = { $lte: Number(budget) };
        }
        if (duration) {
            query.duration = duration;
        }

        const skip = (Number(page) - 1) * Number(limit);
        const trips = await OrganiseTrip.find(query)
            .populate('organizer', 'name username profilePicture travelLevel')
            .skip(skip)
            .limit(Number(limit))
            .sort({ createdAt: -1 });
            
        // Filter minSeats in JS or use aggregate if complex. Simple array filtering for now if needed.
        let filteredTrips = trips;
        if (minSeats) {
            filteredTrips = trips.filter(t => (t.maxPeople - t.joinedMembersCount) >= Number(minSeats));
        }

        res.status(200).json(filteredTrips);
    } catch (err) {
        console.error("Get Trips Error:", err);
        res.status(500).json({ message: "Failed to fetch trips" });
    }
};

exports.getTripDetails = async (req, res) => {
    try {
        const trip = await OrganiseTrip.findById(req.params.id)
            .populate('organizer', 'name username profilePicture travelLevel bio');
            
        if (!trip) return res.status(404).json({ message: "Trip not found" });

        const members = await OrganiseTripMember.find({ trip: trip._id })
            .populate('user', 'name username profilePicture');

        res.status(200).json({ trip, members });
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch trip details" });
    }
};

// --- ITINERARY ---

exports.generateTripItinerary = async (req, res) => {
    try {
        const trip = await OrganiseTrip.findById(req.params.id);
        if (!trip) return res.status(404).json({ message: "Trip not found" });
        if (trip.organizer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
        if (trip.isItineraryLocked) return res.status(400).json({ message: "Itinerary is locked" });

        const itinerary = await generateItinerary(req.body);
        
        trip.aiItinerary = itinerary;
        await trip.save();

        res.status(200).json(itinerary);
    } catch (err) {
        console.error("Generate Itinerary Error:", err);
        res.status(500).json({ message: "Failed to generate AI itinerary" });
    }
};

exports.lockItinerary = async (req, res) => {
    try {
        const trip = await OrganiseTrip.findById(req.params.id);
        if (trip.organizer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
        
        trip.isItineraryLocked = true;
        await trip.save();
        res.status(200).json({ message: "Itinerary locked successfully" });
    } catch (err) {
        res.status(500).json({ message: "Failed to lock itinerary" });
    }
};

// --- REQUESTS ---

exports.submitJoinRequest = async (req, res) => {
    try {
        const existing = await OrganiseTripRequest.findOne({ trip: req.params.id, user: req.user._id });
        if (existing) return res.status(400).json({ message: "You have already submitted a request for this trip" });

        const newRequest = new OrganiseTripRequest({
            ...req.body,
            trip: req.params.id,
            user: req.user._id
        });
        await newRequest.save();

        res.status(201).json({ message: "Join request submitted successfully" });
    } catch (err) {
        res.status(500).json({ message: "Failed to submit request" });
    }
};

exports.getOrganizerRequests = async (req, res) => {
    try {
        const trips = await OrganiseTrip.find({ organizer: req.user._id });
        const tripIds = trips.map(t => t._id);

        const requests = await OrganiseTripRequest.find({ trip: { $in: tripIds }, status: 'pending' })
            .populate('user', 'name username profilePicture')
            .populate('trip', 'title departureDate');

        res.status(200).json(requests);
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch requests" });
    }
};

exports.updateRequestStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const joinRequest = await OrganiseTripRequest.findById(req.params.id);
        if (!joinRequest) return res.status(404).json({ message: "Request not found" });

        const trip = await OrganiseTrip.findById(joinRequest.trip);
        if (trip.organizer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });

        joinRequest.status = status;
        await joinRequest.save();

        if (status === 'accepted') {
            await OrganiseTripMember.create({
                user: joinRequest.user,
                trip: trip._id,
                role: 'member'
            });
            trip.joinedMembersCount += 1;
            trip.isItineraryLocked = true; // Lock itinerary when first member joins
            await trip.save();
        }

        res.status(200).json({ message: `Request ${status}` });
    } catch (err) {
        res.status(500).json({ message: "Failed to update request status" });
    }
};

// --- DISCUSSION ---

exports.addDiscussionMessage = async (req, res) => {
    try {
        const isMember = await OrganiseTripMember.findOne({ trip: req.params.id, user: req.user._id });
        if (!isMember) return res.status(403).json({ message: "Only members can post in discussions" });

        const msg = new OrganiseTripDiscussion({
            ...req.body,
            trip: req.params.id,
            author: req.user._id
        });
        await msg.save();
        
        await msg.populate('author', 'name username profilePicture');
        res.status(201).json(msg);
    } catch (err) {
        res.status(500).json({ message: "Failed to post message" });
    }
};

exports.getDiscussions = async (req, res) => {
    try {
        const isMember = await OrganiseTripMember.findOne({ trip: req.params.id, user: req.user._id });
        if (!isMember) return res.status(403).json({ message: "Not authorized to view discussions" });

        const { channel = 'general' } = req.query;
        const messages = await OrganiseTripDiscussion.find({ trip: req.params.id, channel })
            .populate('author', 'name username profilePicture')
            .sort({ createdAt: 1 });

        res.status(200).json(messages);
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch discussions" });
    }
};
