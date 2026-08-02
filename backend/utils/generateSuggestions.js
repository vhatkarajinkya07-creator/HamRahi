const User = require('../models/user.model');
const { isReservedUsername } = require('./reservedUsernames');

/**
 * Generate unique username suggestions based on user name/base text
 */
async function generateUsernameSuggestions(baseInput) {
  let cleanBase = (baseInput || "traveler")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();

  if (!cleanBase || cleanBase.length < 2) {
    cleanBase = "explorer";
  }

  // Common suffix patterns for suggestions
  const suffixes = [
    "_travels",
    "_explore",
    "_nomad",
    "_voyager",
    "88",
    "99",
    "777",
    "_globetrotter"
  ];

  const candidates = [];
  
  for (const suffix of suffixes) {
    const candidate = `${cleanBase}${suffix}`.slice(0, 30);
    if (!isReservedUsername(candidate) && /^[a-z0-9_]{3,30}$/.test(candidate)) {
      candidates.push(candidate);
    }
  }

  // Check database for existing candidates
  const existingUsers = await User.find({
    username: { $in: candidates }
  }).select('username');

  const existingSet = new Set(existingUsers.map(u => u.username));
  const availableSuggestions = candidates.filter(c => !existingSet.has(c));

  // Return up to 4 unique suggestions
  return availableSuggestions.slice(0, 4);
}

module.exports = generateUsernameSuggestions;
