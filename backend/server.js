const app = require('./app');
const PORT = process.env.PORT || 3000;
const connectDB = require('./config/db.config');

connectDB();

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
server.setTimeout(10 * 60 * 1000); // 10 minutes timeout for large uploads
server.keepAliveTimeout = 10 * 60 * 1000;
server.headersTimeout = 10 * 60 * 1000 + 1000;