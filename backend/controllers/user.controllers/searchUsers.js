const User = require('../../models/user.model');
const Trip = require('../../models/Trip.model');
const Review = require('../../models/Review.model');
const calculateUserBadges = require('../../utils/badgeEngine');
const { toPublicUserDTO } = require('../../utils/publicUserDto');

/**
 * Escapes regex special characters to prevent NoSQL regex injection attacks
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const searchUsers = async (req, res) => {
  try {
    const { q = "", page = 1, limit = 12 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const trimmedQ = q.trim();
    if (!trimmedQ) {
      // If query is empty, return latest active public travelers with usernames
      const [users, total] = await Promise.all([
        User.find({
          isProfilePublic: { $ne: false },
          username: { $exists: true, $ne: "" }
        })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        User.countDocuments({
          isProfilePublic: { $ne: false },
          username: { $exists: true, $ne: "" }
        })
      ]);

      const userDtos = await Promise.all(
        users.map(async (u) => {
          const [trips, reviews] = await Promise.all([
            Trip.find({ user: u._id }),
            Review.find({ user: u._id })
          ]);
          const badges = calculateUserBadges(u.wishlist || [], trips, reviews);
          return toPublicUserDTO(u, {
            badgesCount: badges.filter((b) => b.unlocked).length,
            tripsCount: trips.length
          });
        })
      );

      return res.status(200).json({
        users: userDtos,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1
        }
      });
    }

    // Prepare escaped regexes
    const escapedQ = escapeRegex(trimmedQ);
    const searchRegex = new RegExp(escapedQ, "i");

    // Clean username query if user typed leading '@'
    const cleanUsernameQ = trimmedQ.startsWith("@") ? trimmedQ.slice(1) : trimmedQ;
    const usernameRegex = new RegExp(escapeRegex(cleanUsernameQ), "i");

    const queryFilter = {
      isProfilePublic: { $ne: false },
      username: { $exists: true, $ne: "" },
      $or: [
        { username: usernameRegex },
        { name: searchRegex },
        { country: searchRegex },
        { location: searchRegex }
      ]
    };

    const [users, total] = await Promise.all([
      User.find(queryFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(queryFilter)
    ]);

    const userDtos = await Promise.all(
      users.map(async (u) => {
        const [trips, reviews] = await Promise.all([
          Trip.find({ user: u._id }),
          Review.find({ user: u._id })
        ]);
        const badges = calculateUserBadges(u.wishlist || [], trips, reviews);
        return toPublicUserDTO(u, {
          badgesCount: badges.filter((b) => b.unlocked).length,
          tripsCount: trips.length
        });
      })
    );

    return res.status(200).json({
      users: userDtos,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1
      }
    });

  } catch (err) {
    console.error("Error in searchUsers:", err);
    return res.status(500).json({ message: "Failed to search travelers" });
  }
};

module.exports = searchUsers;
