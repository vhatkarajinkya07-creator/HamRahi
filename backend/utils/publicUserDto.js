/**
 * Transform user model to sanitized Public User DTO
 * Strictly whitelist allowed public properties
 */
function toPublicUserDTO(userDoc, extraStats = {}) {
  if (!userDoc) return null;

  const userObj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : userDoc;

  return {
    username: userObj.username || "",
    name: userObj.name || "Traveler",
    bio: userObj.bio || "",
    profilePicture: typeof userObj.profilePicture === 'object' ? (userObj.profilePicture?.url || "") : (userObj.profilePicture || ""),
    coverPhoto: typeof userObj.coverPhoto === 'object' ? (userObj.coverPhoto?.url || "") : (userObj.coverPhoto || ""),
    location: userObj.location || "",
    country: userObj.country || "",
    travelLevel: userObj.travelLevel || "Explorer",
    languages: Array.isArray(userObj.languages) ? userObj.languages : [],
    socialLinks: {
      instagram: userObj.socialLinks?.instagram || "",
      twitter: userObj.socialLinks?.twitter || "",
      website: userObj.socialLinks?.website || ""
    },
    joinedDate: userObj.createdAt || userObj.joinedDate || null,
    isProfilePublic: userObj.isProfilePublic !== false,
    ...extraStats
  };
}

module.exports = {
  toPublicUserDTO
};
