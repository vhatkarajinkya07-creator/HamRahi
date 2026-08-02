const mongoose = require('mongoose');
const dns = require('dns');

// Resolve local/ISP DNS resolution issues with MongoDB Atlas SRV records by using public DNS
try {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
} catch (e) {
  console.warn('Failed to set public DNS servers, relying on system DNS:', e.message);
}

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI) ;
    console.log('MongoDB connected');
  } catch (err) {
    console.error(err.message);
  }
}

module.exports = connectDB;