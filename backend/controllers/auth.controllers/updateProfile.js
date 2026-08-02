const User = require('../../models/user.model');
const { isReservedUsername } = require('../../utils/reservedUsernames');
const cloudinary = require('../../config/cloudinary');

const safeDestroyCloudinaryAsset = async (oldAsset, newAsset) => {
  try {
    const oldPublicId = typeof oldAsset === 'object' ? oldAsset?.publicId : null;
    const newPublicId = typeof newAsset === 'object' ? newAsset?.publicId : null;

    if (oldPublicId && oldPublicId !== newPublicId) {
      await cloudinary.uploader.destroy(oldPublicId);
    }
  } catch (err) {
    console.error("Failed to delete previous Cloudinary asset:", err);
  }
};

const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      username,
      bio,
      location,
      country,
      profilePicture,
      coverPhoto,
      travelLevel,
      languages,
      socialLinks,
      isProfilePublic
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Build update object dynamically
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();

    if (email && email.toLowerCase() !== user.email) {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(400).json({ message: "Email is already in use by another account" });
      }
      updateData.email = email.toLowerCase();
    }

    if (username !== undefined) {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername !== user.username) {
        if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
          return res.status(400).json({
            message: "Username must be 3-30 lowercase alphanumeric characters or underscores"
          });
        }
        if (isReservedUsername(cleanUsername)) {
          return res.status(400).json({ message: "This username is reserved and cannot be used" });
        }
        if (user.username && user.lastUsernameChange) {
          const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
          const nextAllowedDate = new Date(user.lastUsernameChange.getTime() + thirtyDaysInMs);
          const now = new Date();

          if (now < nextAllowedDate) {
            const diffDays = Math.ceil((nextAllowedDate - now) / (1000 * 60 * 60 * 24));
            return res.status(400).json({
              message: `Username can only be changed once every 30 days. You can change it again in ${diffDays} day(s).`
            });
          }
        }
        const existingUsername = await User.findOne({ username: cleanUsername });
        if (existingUsername && existingUsername._id.toString() !== user._id.toString()) {
          return res.status(400).json({ message: "Username is already taken" });
        }
        updateData.username = cleanUsername;
        updateData.lastUsernameChange = new Date();
      }
    }

    if (bio !== undefined) updateData.bio = bio.slice(0, 300);
    if (location !== undefined) updateData.location = location;
    if (country !== undefined) updateData.country = country;

    // Profile Picture Object handling & Asset Deletion
    if (profilePicture !== undefined) {
      const normalizedPic = typeof profilePicture === 'string'
        ? { url: profilePicture, publicId: "" }
        : { url: profilePicture?.url || "", publicId: profilePicture?.publicId || "" };

      await safeDestroyCloudinaryAsset(user.profilePicture, normalizedPic);
      updateData.profilePicture = normalizedPic;
    }

    // Cover Photo Object handling & Asset Deletion
    if (coverPhoto !== undefined) {
      const normalizedCover = typeof coverPhoto === 'string'
        ? { url: coverPhoto, publicId: "" }
        : { url: coverPhoto?.url || "", publicId: coverPhoto?.publicId || "" };

      await safeDestroyCloudinaryAsset(user.coverPhoto, normalizedCover);
      updateData.coverPhoto = normalizedCover;
    }

    if (travelLevel !== undefined) updateData.travelLevel = travelLevel;
    if (Array.isArray(languages)) updateData.languages = languages;
    if (isProfilePublic !== undefined) updateData.isProfilePublic = Boolean(isProfilePublic);
    if (socialLinks && typeof socialLinks === 'object') {
      updateData.socialLinks = {
        instagram: socialLinks.instagram || "",
        twitter: socialLinks.twitter || "",
        website: socialLinks.website || ""
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updateData },
      { returnDocument: 'after', runValidators: true }
    ).select("-password -verificationToken -verificationTokenExpires -registrationSession");

    return res.status(200).json({
      message: "Profile updated successfully",
      user: updatedUser
    });
  } catch (err) {
    console.error("Error updating profile:", err);
    return res.status(500).json({ message: "Server error updating profile" });
  }
};

module.exports = updateProfile;
