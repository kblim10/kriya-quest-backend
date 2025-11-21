const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

// Customer address management
router.post('/addresses', protect, authorize('customer'), addAddress);
router.put('/addresses/:addressId', protect, authorize('customer'), updateAddress);
router.delete('/addresses/:addressId', protect, authorize('customer'), deleteAddress);

module.exports = router;
