const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Support multiple MongoDB connection variables
    // ORMONGO_RS_URL: ObjectRocket replica set (recommended for production)
    // ORMONGO_URL: ObjectRocket single node
    // MONGODB_URI: Custom MongoDB connection
    const mongoUri = process.env.ORMONGO_RS_URL || process.env.ORMONGO_URL || process.env.MONGODB_URI;
    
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
