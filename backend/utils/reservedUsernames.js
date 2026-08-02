const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "humrahi",
  "official",
  "support",
  "help",
  "info",
  "contact",
  "api",
  "auth",
  "login",
  "register",
  "settings",
  "profile",
  "travelers",
  "community",
  "user",
  "users",
  "dashboard",
  "wishlist",
  "itinerary",
  "trip",
  "trips",
  "destination",
  "destinations",
  "explore",
  "search",
  "null",
  "undefined",
  "root",
  "system",
  "mod",
  "moderator",
  "security",
  "privacy",
  "terms",
  "about",
  "faq"
]);

function isReservedUsername(username) {
  if (!username) return true;
  return RESERVED_USERNAMES.has(username.toLowerCase().trim());
}

module.exports = {
  RESERVED_USERNAMES,
  isReservedUsername
};
