const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/adminAuth');
const adminController = require('../controllers/adminController');

// Semua routes di sini require authentication + admin role
router.use(protect);
router.use(adminOnly);

// Invite Token Management
router.post('/invites', adminController.generateInvite);
router.get('/invites', adminController.getInvites);
router.get('/invites/stats', adminController.getInviteStats);
router.delete('/invites/:id', adminController.revokeInvite);
router.post('/invites/:id/resend', adminController.resendInvite);

// User Management
router.get('/users', adminController.getUsers);
router.get('/users/stats', adminController.getUserStats);

module.exports = router;
