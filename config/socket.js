const socketIO = require('socket.io');

let io;

/**
 * Initialize Socket.IO server
 * @param {Object} server - HTTP server instance
 */
const initializeSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:5173',
        process.env.GAME_URL || 'http://localhost:3000'
      ],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ Socket connected: ${socket.id}`);

    // Join room based on user ID (for targeted notifications)
    socket.on('join', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`👤 User ${userId} joined room`);
    });

    // Join room based on role (for broadcast to all admins, craftsmen, etc)
    socket.on('join_role', (role) => {
      socket.join(`role_${role}`);
      console.log(`👥 Socket joined role room: ${role}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  console.log('🔌 Socket.IO initialized');
  return io;
};

/**
 * Get Socket.IO instance
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initializeSocket first.');
  }
  return io;
};

/**
 * Emit event to specific user
 * @param {String} userId - User ID
 * @param {String} event - Event name
 * @param {Object} data - Data to send
 */
const emitToUser = (userId, event, data) => {
  if (!io) return;
  io.to(`user_${userId}`).emit(event, data);
  console.log(`📤 Emitted '${event}' to user ${userId}`);
};

/**
 * Emit event to specific role (all users with that role)
 * @param {String} role - User role (admin, craftsman, customer)
 * @param {String} event - Event name
 * @param {Object} data - Data to send
 */
const emitToRole = (role, event, data) => {
  if (!io) return;
  io.to(`role_${role}`).emit(event, data);
  console.log(`📤 Emitted '${event}' to role ${role}`);
};

/**
 * Broadcast event to all connected clients
 * @param {String} event - Event name
 * @param {Object} data - Data to send
 */
const broadcast = (event, data) => {
  if (!io) return;
  io.emit(event, data);
  console.log(`📢 Broadcasted '${event}' to all clients`);
};

/**
 * Notification Events
 */
const NotificationEvents = {
  // Order events
  ORDER_CREATED: 'order:created',
  ORDER_CONFIRMED: 'order:confirmed',
  ORDER_UPDATED: 'order:updated',
  ORDER_CANCELLED: 'order:cancelled',
  ORDER_COMPLETED: 'order:completed',

  // Product events
  PRODUCT_APPROVED: 'product:approved',
  PRODUCT_REJECTED: 'product:rejected',

  // Invite events
  INVITE_RECEIVED: 'invite:received',

  // Payment events
  PAYMENT_SUCCESS: 'payment:success',
  PAYMENT_PENDING: 'payment:pending',
  PAYMENT_FAILED: 'payment:failed',

  // Coin events
  COIN_EARNED: 'coin:earned',
  COIN_SPENT: 'coin:spent',

  // General notification
  NOTIFICATION: 'notification'
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitToRole,
  broadcast,
  NotificationEvents
};
