const mongoose = require('mongoose');
const dns = require('dns');

// Only use custom DNS servers in local development if needed for ISP SRV resolution issues.
// Cloud providers (Render, AWS, etc.) have their own internal DNS resolvers; overriding them causes timeouts.
if (process.env.NODE_ENV !== 'production' && process.env.CUSTOM_DNS === 'true') {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
  } catch (dnsErr) {
    console.warn('Could not set custom DNS servers:', dnsErr.message);
  }
}

const connectDB = async () => {
  const rawUri = process.env.MONGO_URI;

  if (!rawUri || !rawUri.trim()) {
    console.error('❌ [MongoDB Error]: MONGO_URI is not defined in environment variables!');
    console.error('👉 If deploying on Render, please add MONGO_URI in your Render Dashboard -> Service -> Environment tab.');
    return;
  }

  const mongoUri = rawUri.trim();

  try {
    console.log('🔄 Connecting to MongoDB...');
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000, // Timeout after 10s instead of hanging 30s
    });
    console.log(`✅ MongoDB connected successfully: ${conn.connection.host}`);
    
    const autoSeedDestinations = require('../utils/autoSeed');
    await autoSeedDestinations();
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('🔍 Common causes:');
    console.error('   1. MongoDB Atlas Network Access: Ensure 0.0.0.0/0 (Allow from anywhere) is whitelisted in Atlas.');
    console.error('   2. Incorrect MONGO_URI credentials in Render environment variables.');
    console.error('   3. Database user lacks read/write permissions.');
  }
};

module.exports = connectDB;