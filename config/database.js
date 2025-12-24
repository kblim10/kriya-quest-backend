const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // MongoDB connection from environment variable
    // Use MongoDB Atlas or any external MongoDB service
    const mongoUri = process.env.MONGODB_URI;
    
    if (!mongoUri) {
      throw new Error('MongoDB URI tidak ditemukan. Set MONGODB_URI di .env');
    }
    
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
