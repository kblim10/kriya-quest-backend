const express = require('express');
const router = express.Router();
const {
  createOrder,
  confirmOrder,
  getMyOrders,
  getStoreOrders,
  getAllOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Public route (dari game Godot)
router.post('/', createOrder);

// Admin routes
router.get('/', protect, authorize('admin'), getAllOrders);

// Customer routes
router.get('/my-orders', protect, authorize('customer'), getMyOrders);
router.put('/:id/confirm', protect, authorize('customer'), confirmOrder);

// Craftsman routes
router.get('/store-orders', protect, authorize('craftsman'), getStoreOrders);
router.put('/:id/status', protect, authorize('craftsman'), updateOrderStatus);

// Shared routes
router.get('/:id', protect, getOrder);
router.put('/:id/cancel', protect, cancelOrder);

module.exports = router;
