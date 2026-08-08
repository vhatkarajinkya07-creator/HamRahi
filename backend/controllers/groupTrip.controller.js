const GroupTrip = require('../models/GroupTrip.model');
const GroupMember = require('../models/GroupMember.model');
const GroupExpense = require('../models/GroupExpense.model');
const GroupPoll = require('../models/GroupPoll.model');
const crypto = require('crypto');

// Generate unique invite code
const generateInviteCode = () => {
  return 'HR-' + crypto.randomBytes(3).toString('hex').toUpperCase();
};

exports.createGroupTrip = async (req, res) => {
  try {
    const userId = req.user.id;
    const tripData = req.body;
    
    // Create Trip
    const newTrip = new GroupTrip({
      ...tripData,
      organizer: userId,
      inviteCode: generateInviteCode(),
      status: 'upcoming'
    });
    await newTrip.save();

    // Create Organizer Member entry
    const newMember = new GroupMember({
      groupTrip: newTrip._id,
      user: userId,
      role: 'Organizer'
    });
    await newMember.save();

    // Add member ref to trip
    newTrip.members.push(newMember._id);
    await newTrip.save();

    res.status(201).json({ success: true, trip: newTrip });
  } catch (error) {
    console.error("Create Group Trip Error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.getGroupTrips = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Find memberships for this user
    const memberships = await GroupMember.find({ user: userId }).populate('groupTrip');
    const trips = memberships.map(m => m.groupTrip).filter(t => t != null);
    
    // Dynamically update status if dates have passed
    const today = new Date();
    today.setHours(0,0,0,0);
    
    for (let trip of trips) {
       const start = new Date(trip.startDate);
       const end = new Date(trip.endDate);
       let newStatus = trip.status;
       
       if (today >= start && today <= end) {
          newStatus = 'active';
       } else if (today < start) {
          newStatus = 'upcoming';
       } else if (today > end) {
          newStatus = 'completed';
       }
       
       if (newStatus !== trip.status) {
          trip.status = newStatus;
          await GroupTrip.findByIdAndUpdate(trip._id, { status: newStatus });
       }
    }
    
    res.status(200).json({ success: true, trips });
  } catch (error) {
    console.error("Get Group Trips Error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.getGroupTripById = async (req, res) => {
  try {
    const tripId = req.params.id;
    const userId = req.user.id;

    // Verify membership
    const isMember = await GroupMember.findOne({ groupTrip: tripId, user: userId });
    if (!isMember) {
      return res.status(403).json({ success: false, message: "Not authorized to view this trip" });
    }

    const trip = await GroupTrip.findById(tripId)
      .populate({
        path: 'members',
        populate: { path: 'user', select: 'name username profilePicture badgesCount location country' }
      })
      .populate('organizer', 'name username profilePicture')
      .populate('checklist.assignedTo', 'name')
      .populate('sharedNotes.createdBy', 'name');

    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found" });
    }

    // Dynamic status check
    const today = new Date();
    today.setHours(0,0,0,0);
    const start = new Date(trip.startDate);
    const end = new Date(trip.endDate);
    
    let computedStatus = trip.status;
    if (today >= start && today <= end) {
       computedStatus = 'active';
    } else if (today < start) {
       computedStatus = 'upcoming';
    } else if (today > end) {
       computedStatus = 'completed';
    }

    if (computedStatus !== trip.status) {
       trip.status = computedStatus;
       await trip.save();
    }

    // Get expenses and polls
    const expenses = await GroupExpense.find({ groupTrip: tripId })
        .populate('paidBy', 'name profilePicture')
        .populate('participants', 'name');
        
    const polls = await GroupPoll.find({ groupTrip: tripId })
        .populate('createdBy', 'name')
        .populate('options.votes', 'name');

    res.status(200).json({ success: true, trip, expenses, polls });
  } catch (error) {
    console.error("Get Group Trip By ID Error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.joinWithInviteCode = async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const userId = req.user.id;

    const trip = await GroupTrip.findOne({ inviteCode, inviteEnabled: true });
    if (!trip) {
      return res.status(404).json({ success: false, message: "Invalid or disabled invite code" });
    }

    // Check if already a member
    const existingMember = await GroupMember.findOne({ groupTrip: trip._id, user: userId });
    if (existingMember) {
      return res.status(400).json({ success: false, message: "Already a member of this trip" });
    }

    if (trip.members.length >= trip.maxMembers) {
      return res.status(400).json({ success: false, message: "Trip is full" });
    }

    const newMember = new GroupMember({
      groupTrip: trip._id,
      user: userId,
      role: 'Member'
    });
    await newMember.save();

    trip.members.push(newMember._id);
    await trip.save();

    res.status(200).json({ success: true, tripId: trip._id });
  } catch (error) {
    console.error("Join Trip Error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.getInviteDetails = async (req, res) => {
    try {
        const { inviteCode } = req.params;
        const trip = await GroupTrip.findOne({ inviteCode, inviteEnabled: true })
            .select('name destination heroImage startDate endDate')
            .populate('organizer', 'name profilePicture');
            
        if (!trip) {
            return res.status(404).json({ success: false, message: "Invalid or disabled invite code" });
        }
        
        res.status(200).json({ success: true, trip });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

exports.updateLocation = async (req, res) => {
  try {
    const tripId = req.params.id;
    const userId = req.user.id;
    const { lat, lng, enabled } = req.body;

    const member = await GroupMember.findOne({ groupTrip: tripId, user: userId });
    if (!member) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    member.locationSharingEnabled = enabled;
    if (enabled && lat && lng) {
      member.lastLocation = { lat, lng };
      member.lastLocationUpdatedAt = new Date();
    }
    await member.save();

    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

exports.addExpense = async (req, res) => {
    try {
        const tripId = req.params.id;
        const userId = req.user.id;
        
        // Ensure user is member
        const member = await GroupMember.findOne({ groupTrip: tripId, user: userId });
        if(!member) return res.status(403).json({ success: false, message: "Not authorized" });

        const expense = new GroupExpense({
            ...req.body,
            groupTrip: tripId,
            createdBy: userId
        });
        
        await expense.save();
        
        // Split calculation
        if (expense.splitType === 'Equal') {
            const splitAmount = expense.amount / expense.participants.length;
            for (let pid of expense.participants) {
                await GroupMember.findOneAndUpdate(
                    { groupTrip: tripId, user: pid },
                    { $inc: { amountOwed: splitAmount } }
                );
            }
            await GroupMember.findOneAndUpdate(
                { groupTrip: tripId, user: expense.paidBy },
                { $inc: { amountPaid: expense.amount } }
            );
        }
        
        res.status(201).json({ success: true, expense });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error adding expense" });
    }
};

exports.addPoll = async (req, res) => {
    try {
        const tripId = req.params.id;
        const userId = req.user.id;
        
        const poll = new GroupPoll({
            ...req.body,
            groupTrip: tripId,
            createdBy: userId
        });
        await poll.save();
        res.status(201).json({ success: true, poll });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error adding poll" });
    }
};

exports.votePoll = async (req, res) => {
    try {
        const { id, pollId } = req.params;
        const { optionId } = req.body;
        const userId = req.user.id;
        
        const poll = await GroupPoll.findById(pollId);
        if(!poll) return res.status(404).json({ success: false, message: "Poll not found" });
        
        // Remove existing vote if not multiple choice
        if (!poll.multipleChoice) {
            poll.options.forEach(opt => {
                opt.votes = opt.votes.filter(v => v.toString() !== userId.toString());
            });
        }
        
        // Add new vote
        const option = poll.options.id(optionId);
        if(option && !option.votes.includes(userId)) {
            option.votes.push(userId);
        }
        
        await poll.save();
        res.status(200).json({ success: true, poll });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error voting" });
    }
};

exports.settleExpenses = async (req, res) => {
    try {
        const tripId = req.params.id;
        const userId = req.user.id;
        
        // Verify organizer
        const member = await GroupMember.findOne({ groupTrip: tripId, user: userId });
        if(!member || member.role !== 'Organizer') {
            return res.status(403).json({ success: false, message: "Only the organizer can settle expenses" });
        }
        
        // Reset balances for all members in the trip
        await GroupMember.updateMany(
            { groupTrip: tripId },
            { $set: { amountPaid: 0, amountOwed: 0 } }
        );
        
        // Mark all expenses as settled
        await GroupExpense.updateMany(
            { groupTrip: tripId },
            { $set: { settledStatus: true } }
        );
        
        res.status(200).json({ success: true, message: "Expenses settled successfully" });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error settling expenses" });
    }
};

exports.addItineraryActivity = async (req, res) => {
    try {
        const tripId = req.params.id;
        const { dayIndex, activity } = req.body;
        
        const trip = await GroupTrip.findById(tripId);
        if (!trip) return res.status(404).json({ success: false, message: "Trip not found" });
        
        if (!trip.days[dayIndex]) {
            return res.status(400).json({ success: false, message: "Invalid day index" });
        }
        
        activity.suggestedBy = req.user.id;
        trip.days[dayIndex].activities.push(activity);
        
        await trip.save();
        res.status(200).json({ success: true, trip });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error adding activity" });
    }
};
exports.updateGroupTrip = async (req, res) => {
    try {
        const tripId = req.params.id;
        const userId = req.user.id;
        const updates = req.body;
        
        // Ensure user is the organizer
        const member = await GroupMember.findOne({ groupTrip: tripId, user: userId });
        if(!member || member.role !== 'Organizer') {
            return res.status(403).json({ success: false, message: "Only the organizer can update the trip" });
        }
        
        const trip = await GroupTrip.findByIdAndUpdate(tripId, { $set: updates }, { new: true });
        res.status(200).json({ success: true, trip });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error updating trip" });
    }
};

exports.updateMemberTags = async (req, res) => {
    try {
        const { id, memberId } = req.params;
        const { tags } = req.body;
        const userId = req.user.id;
        
        // Ensure user is the organizer of the trip
        const isOrganizer = await GroupMember.findOne({ groupTrip: id, user: userId, role: 'Organizer' });
        if(!isOrganizer) {
            return res.status(403).json({ success: false, message: "Only the organizer can add tags" });
        }
        
        const member = await GroupMember.findByIdAndUpdate(
            memberId,
            { $set: { tags: tags || [] } },
            { new: true }
        ).populate('user', 'name username profilePicture');
        
        if (!member) {
            return res.status(404).json({ success: false, message: "Member not found" });
        }
        
        res.status(200).json({ success: true, member });
    } catch(err) {
        res.status(500).json({ success: false, message: "Error updating tags" });
    }
};
