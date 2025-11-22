const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware untuk memastikan user adalah admin
 * Harus digunakan setelah protect middleware (auth.js)
 */
const adminOnly = async (req, res, next) => {
  try {
    // Check apakah user sudah ter-authenticate (dari middleware sebelumnya)
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Check apakah user adalah admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error during authorization',
      error: error.message
    });
  }
};

/**
 * Middleware untuk restrict access by roles
 * Usage: restrictTo('admin', 'craftsman')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}`
      });
    }

    next();
  };
};

module.exports = { adminOnly, restrictTo };
