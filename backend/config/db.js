const mongoose = require('mongoose');

/**
 * Connects to MongoDB once at startup.
 */
async function connectDB() {
  const uri =
    process.env.MONGODB_URI ||
    process.env.DB_URL ||
    'mongodb://127.0.0.1:27017/smart_college_erp';
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
}

module.exports = { connectDB };
