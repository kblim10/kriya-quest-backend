const express = require('express');
const router = express.Router();
const {
  register,
  registerCraftsman,
  validateInviteToken,
  login,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  createAdmin
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.post('/register', register); // Customer only
router.post('/register/craftsman', registerCraftsman); // Craftsman with invite token
router.get('/validate-invite/:token', validateInviteToken); // Validate invite token
router.post('/login', login);
router.post('/create-admin', createAdmin); // One-time admin setup with secret key

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

// Customer address management
router.post('/addresses', protect, authorize('customer'), addAddress);
router.put('/addresses/:addressId', protect, authorize('customer'), updateAddress);
router.delete('/addresses/:addressId', protect, authorize('customer'), deleteAddress);

module.exports = router;
