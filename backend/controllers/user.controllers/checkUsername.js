const User = require('../../models/user.model');
const { isReservedUsername } = require('../../utils/reservedUsernames');
const generateUsernameSuggestions = require('../../utils/generateSuggestions');

const checkUsername = async (req, res) => {
  try {
    const rawUsername = (req.query.username || "").trim().toLowerCase();

    if (!rawUsername) {
      return res.status(400).json({
        available: false,
        message: "Username is required",
        suggestions: []
      });
    }

    // Format regex check
    const isValidFormat = /^[a-z0-9_]{3,30}$/.test(rawUsername);
    if (!isValidFormat) {
      const suggestions = await generateUsernameSuggestions(rawUsername);
      return res.status(200).json({
        available: false,
        message: "Username must be 3-30 lowercase alphanumeric characters or underscores",
        suggestions
      });
    }

    // Reserved words check
    if (isReservedUsername(rawUsername)) {
      const suggestions = await generateUsernameSuggestions(rawUsername);
      return res.status(200).json({
        available: false,
        message: "This username is reserved by the system",
        suggestions
      });
    }

    // Database uniqueness check
    const existing = await User.findOne({ username: rawUsername });
    if (existing) {
      const suggestions = await generateUsernameSuggestions(rawUsername);
      return res.status(200).json({
        available: false,
        message: "Username is already taken",
        suggestions
      });
    }

    return res.status(200).json({
      available: true,
      message: "Username is available",
      suggestions: []
    });

  } catch (err) {
    console.error("Error in checkUsername:", err);
    return res.status(500).json({ message: "Server error checking username" });
  }
};

module.exports = checkUsername;
