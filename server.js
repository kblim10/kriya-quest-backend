require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');
const { initializeSocket } = require('./config/socket');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Initialize app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
initializeSocket(server);

// Connect to database
connectDB();

// Middleware
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'https://kriya-quest-dashboard.netlify.app',
    'https://kriya-quest-dashboard.vercel.app',
    /vercel\.app$/,
    /netlify\.app$/,
    process.env.GAME_URL || 'http://localhost:3000'
  ],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static folder untuk uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/stores', require('./routes/storeRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/game', require('./routes/gameRoutes')); // Game integration

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Kriya-Quest API is running!',
    timestamp: new Date().toISOString()
  });
});

// Root route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Kriya-Quest API',
    version: '1.1.0',
    features: ['REST API', 'WebSocket', 'Real-time Notifications', 'Payment Gateway'],
    endpoints: {
      auth: '/api/auth',
      admin: '/api/admin',
      products: '/api/products',
      orders: '/api/orders',
      stores: '/api/stores',
      payments: '/api/payments',
      game: '/api/game',
      health: '/api/health'
    }
  });
});

// Error handlers (harus di akhir)
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`\n🚀 Kriya-Quest API Server`);
  console.log(`📡 Running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL}`);
  console.log(`🎮 Game URL: ${process.env.GAME_URL}`);
  console.log(`🔌 Socket.IO: Enabled`);
  console.log(`💳 Payment Gateway: Midtrans ${process.env.MIDTRANS_IS_PRODUCTION === 'true' ? 'Production' : 'Sandbox'}`);
  console.log(`\n✅ Server started successfully!\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  // Close server & exit
  server.close(() => process.exit(1));
});
