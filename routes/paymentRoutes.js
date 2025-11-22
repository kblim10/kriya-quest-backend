const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createPayment,
  paymentNotification,
  checkPaymentStatus
} = require('../controllers/paymentController');

// Create payment (Customer only)
router.post('/create', protect, createPayment);

// Midtrans webhook notification (public - called by Midtrans)
router.post('/notification', paymentNotification);

// Check payment status
router.get('/status/:orderId', protect, checkPaymentStatus);

module.exports = router;
