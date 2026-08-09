const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet')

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
app.use(helmet({ crossOriginOpenerPolicy: false, crossOriginResourcePolicy: false }));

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

module.exports = app;
