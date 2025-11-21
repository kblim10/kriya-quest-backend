const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Support untuk Heroku ObjectRocket add-on
    const mongoUri = process.env.MONGODB_URI || process.env.OBJECTROCKET_URL;
    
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
