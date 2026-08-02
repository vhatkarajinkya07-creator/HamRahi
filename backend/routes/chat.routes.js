const express = require("express");
const rateLimit = require("express-rate-limit");
const sendMessage = require("../controllers/chat.controllers/sendMessage");

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 15,             // 15 messages per min for one IP
  message: { error: "Too many messages. Please slow down." },
});

router.post("/", chatLimiter, sendMessage);

module.exports = router;