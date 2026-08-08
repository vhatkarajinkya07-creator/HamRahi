const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (_req, file) => {
    const format = file.mimetype ? file.mimetype.split("/")[1] : "png";
    const validFormat = ["jpg", "jpeg", "png", "webp", "gif"].includes(format) ? format : "png";

    return {
      folder: "humrahi/diary",
      resource_type: "auto",
      format: validFormat,
    };
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

module.exports = upload;
