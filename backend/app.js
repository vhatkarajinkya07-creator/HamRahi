const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');

require('dotenv').config();

const app = express();

const rawClientUrl = process.env.CLIENT_URL || '';
const clientUrl = rawClientUrl.replace(/\/+$/, '');

app.use(
  cors({
    origin(origin, callback) {
      // Allow any requesting origin (reflect origin) so Vercel preview & prod domains work seamlessly
      return callback(null, true);
    },
    credentials: true,
  }),
);

const mongoose = require('mongoose');

app.get('/', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbStatus = dbStates[mongoose.connection.readyState] || 'unknown';
  res.json({
    status: 'ok',
    message: 'HamRahi Backend API is running',
    database: dbStatus,
  });
});

app.use(express.json());
app.use(cookieParser());
<<<<<<< HEAD
app.use(helmet({ crossOriginOpenerPolicy: false }));
// Disabled mongoSanitize due to Express 5 compatibility issue with req.query getter
// app.use(mongoSanitize());
app.use(compression());

// Global Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api', limiter);
=======
app.use(helmet({ crossOriginOpenerPolicy: false, crossOriginResourcePolicy: false }));
>>>>>>> 1f469eb8ebc19e35fc6eca6066f34c66871f4918

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/destination', require('./routes/destination.routes'));
app.use("/api/test", require("./routes/test.routes"));
app.use('/api/wishlist', require('./routes/wishlist.routes'));
app.use("/api/itinerary", require("./routes/itinerary.routes"));
app.use("/api/trips", require("./routes/trip.routes"));
app.use("/api/upload", require("./routes/upload.routes"));
app.use("/api/chat", require("./routes/chat.routes")) ;
app.use("/api/users", require("./routes/user.routes"));
app.use('/api/travel-news', require('./routes/travelNews.routes'));
app.use('/api/community', require('./routes/community.routes'));
app.use('/api/group-trips', require('./routes/groupTrip.routes'));
app.use('/api/currency', require('./routes/currency.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

// Global Error Handler
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;
