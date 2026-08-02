/**
 * Generates transformed Cloudinary URL with auto format/quality and cache-busting version parameter
 */
export function getOptimizedImageUrl(imageObjOrUrl, type = "avatar") {
  if (!imageObjOrUrl) return "";

  let rawUrl = "";
  if (typeof imageObjOrUrl === "string") {
    rawUrl = imageObjOrUrl;
  } else if (typeof imageObjOrUrl === "object" && imageObjOrUrl.url) {
    rawUrl = imageObjOrUrl.url;
  }

  if (!rawUrl) return "";

  // If not a Cloudinary URL, return raw URL as fallback
  if (!rawUrl.includes("res.cloudinary.com") || !rawUrl.includes("/upload/")) {
    return rawUrl;
  }

  // Inject Cloudinary transformations before /upload/
  const transformParams =
    type === "avatar"
      ? "c_fill,g_face,w_512,h_512,f_auto,q_auto"
      : "c_fill,w_1600,h_500,f_auto,q_auto";

  const transformedUrl = rawUrl.replace("/upload/", `/upload/${transformParams}/`);

  return transformedUrl;
}

/**
 * Appends cache-busting timestamp parameter to force immediate browser refresh
 */
export function getCacheBustUrl(url) {
  if (!url) return "";
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${Date.now()}`;
}
