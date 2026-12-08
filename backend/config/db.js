const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agentic_rag');
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`);
    console.log('💡 Start MongoDB with: mongod  (or use MongoDB Atlas URI)');
    process.exit(1);
  }
};

module.exports = connectDB;
