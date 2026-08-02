const User = require('../../models/user.model');
const Trip = require('../../models/Trip.model');
const Review = require('../../models/Review.model');
const Destination = require('../../models/Destination.model');
const calculateUserBadges = require('../../utils/badgeEngine');
const { toPublicUserDTO } = require('../../utils/publicUserDto');

const getPublicProfile = async (req, res) => {
  try {
    const rawUsername = (req.params.username || "").trim().toLowerCase();

    if (!rawUsername) {
      return res.status(404).json({ message: "Traveler not found" });
    }

    const user = await User.findOne({
      username: rawUsername,
      isProfilePublic: { $ne: false }
    });

    if (!user) {
      return res.status(404).json({ message: "Traveler profile not found or is private" });
    }

    // Fetch user public trips and reviews
    const [trips, reviews] = await Promise.all([
      Trip.find({ user: user._id }).sort({ startDate: -1 }),
      Review.find({ user: user._id }).sort({ createdAt: -1 })
    ]);

    // Populate destination details for reviews
    const destinationIds = [...new Set(reviews.map((r) => r.destination).filter(Boolean))];
    const destinations = await Destination.find({ id: { $in: destinationIds } }).select("id title heroImage country category");
    const destMap = {};
    destinations.forEach((d) => {
      destMap[d.id] = d;
    });

    const sanitizedReviews = reviews.map((r) => ({
      destinationId: r.destination,
      destinationName: destMap[r.destination]?.title || r.destination,
      heroImage: destMap[r.destination]?.heroImage || "",
      country: destMap[r.destination]?.country || "",
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt
    }));

    // Extract photo gallery from trip diary entries
    const galleryPhotos = [];
    trips.forEach((t) => {
      if (Array.isArray(t.diary)) {
        t.diary.forEach((entry) => {
          if (entry.photo) {
            galleryPhotos.push({
              url: entry.photo,
              date: entry.date,
              text: entry.text,
              tripName: t.name,
              destination: t.destination
            });
          }
        });
      }
    });

    // Compute badges
    const badges = calculateUserBadges(user.wishlist || [], trips, reviews);
    const unlockedBadges = badges.filter((b) => b.unlocked);

    // Compute stats
    const completedTrips = trips.filter((t) => t.status === "completed");
    const uniqueCountries = new Set(trips.map((t) => t.country).filter(Boolean)).size;
    const avgRating =
      reviews.length === 0
        ? 0
        : Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1));

    // Public trips (excluding sensitive user references)
    const sanitizedTrips = trips.map((t) => ({
      name: t.name,
      destination: t.destination,
      country: t.country,
      heroImage: t.heroImage,
      status: t.status,
      startDate: t.startDate,
      endDate: t.endDate,
      daysCount: t.daysCount,
      budget: t.budget,
      travelStyle: t.travelStyle,
      itinerarySummary: t.itinerarySummary
    }));

    const userDto = toPublicUserDTO(user);

    return res.status(200).json({
      user: userDto,
      stats: {
        totalTrips: trips.length,
        completedTrips: completedTrips.length,
        countriesVisited: uniqueCountries,
        reviewsCount: reviews.length,
        averageRating: avgRating,
        badgesUnlocked: unlockedBadges.length,
        totalBadges: badges.length
      },
      badges,
      recentTrips: sanitizedTrips,
      gallery: galleryPhotos,
      recentReviews: sanitizedReviews
    });

  } catch (err) {
    console.error("Error in getPublicProfile:", err);
    return res.status(500).json({ message: "Failed to retrieve public traveler profile" });
  }
};

module.exports = getPublicProfile;
