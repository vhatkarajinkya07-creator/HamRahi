const cloudinary = require('../config/cloudinary');

const deletePhoto = async (req, res) => {
  try {
    const { publicId } = req.body;

    if (!publicId) {
      return res.status(400).json({ message: "publicId is required" });
    }

    const result = await cloudinary.uploader.destroy(publicId);

    return res.status(200).json({
      message: "Asset deleted successfully",
      result
    });
  } catch (err) {
    console.error("Cloudinary deletion error:", err);
    return res.status(500).json({ message: "Failed to delete Cloudinary asset" });
  }
};

module.exports = deletePhoto;
