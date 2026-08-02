const express = require("express");
const auth = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
const uploadPhoto = require("../controllers/upload.controller");
const deletePhoto = require("../controllers/delete.controller");

const router = express.Router();

// POST /api/upload/photo  — multipart/form-data, field name: "photo"
router.post("/photo", auth, upload.single("photo"), uploadPhoto);

// POST /api/upload/delete — JSON body: { publicId }
router.post("/delete", auth, deletePhoto);

module.exports = router;
