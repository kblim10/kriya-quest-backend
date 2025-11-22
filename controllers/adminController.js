const crypto = require('crypto');
const InviteToken = require('../models/InviteToken');
const User = require('../models/User');

/**
 * @desc    Generate invite token untuk craftsman
 * @route   POST /api/admin/invites
 * @access  Admin only
 */
exports.generateInvite = async (req, res) => {
  try {
    const { email, expiresInDays = 7 } = req.body;

    // Validasi email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check apakah email sudah terdaftar
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Check apakah sudah ada pending invite untuk email ini
    const existingInvite = await InviteToken.findOne({
      email: email.toLowerCase(),
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (existingInvite) {
      return res.status(400).json({
        success: false,
        message: 'An active invite already exists for this email',
        invite: {
          token: existingInvite.token,
          expiresAt: existingInvite.expiresAt
        }
      });
    }

    // Generate unique token
    const token = crypto.randomBytes(32).toString('hex');

    // Calculate expiry date
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

    // Create invite token
    const inviteToken = await InviteToken.create({
      token,
      email: email.toLowerCase(),
      role: 'craftsman',
      expiresAt,
      createdBy: req.user._id
    });

    // Populate createdBy field
    await inviteToken.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Invite token generated successfully',
      data: {
        inviteToken,
        inviteLink: `${process.env.FRONTEND_URL}/register/craftsman?token=${token}`
      }
    });
  } catch (error) {
    console.error('Generate invite error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate invite token',
      error: error.message
    });
  }
};

/**
 * @desc    Get all invite tokens (with filters)
 * @route   GET /api/admin/invites
 * @access  Admin only
 */
exports.getInvites = async (req, res) => {
  try {
    const { status, email, page = 1, limit = 20 } = req.query;

    // Build query
    const query = {};
    if (status) query.status = status;
    if (email) query.email = { $regex: email, $options: 'i' };

    // Pagination
    const skip = (page - 1) * limit;

    // Get invites
    const invites = await InviteToken.find(query)
      .populate('createdBy', 'name email')
      .populate('usedBy', 'name email')
      .populate('revokedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await InviteToken.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        invites,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get invites error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch invites',
      error: error.message
    });
  }
};

/**
 * @desc    Get invite statistics
 * @route   GET /api/admin/invites/stats
 * @access  Admin only
 */
exports.getInviteStats = async (req, res) => {
  try {
    const stats = await InviteToken.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const statsObj = {
      total: 0,
      pending: 0,
      used: 0,
      expired: 0,
      revoked: 0
    };

    stats.forEach(stat => {
      statsObj[stat._id] = stat.count;
      statsObj.total += stat.count;
    });

    res.status(200).json({
      success: true,
      data: statsObj
    });
  } catch (error) {
    console.error('Get invite stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch invite statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Revoke invite token
 * @route   DELETE /api/admin/invites/:id
 * @access  Admin only
 */
exports.revokeInvite = async (req, res) => {
  try {
    const { id } = req.params;

    const invite = await InviteToken.findById(id);

    if (!invite) {
      return res.status(404).json({
        success: false,
        message: 'Invite token not found'
      });
    }

    if (invite.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot revoke invite with status: ${invite.status}`
      });
    }

    await invite.revoke(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Invite token revoked successfully',
      data: invite
    });
  } catch (error) {
    console.error('Revoke invite error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to revoke invite token',
      error: error.message
    });
  }
};

/**
 * @desc    Resend invite (generate new token untuk email yang sama)
 * @route   POST /api/admin/invites/:id/resend
 * @access  Admin only
 */
exports.resendInvite = async (req, res) => {
  try {
    const { id } = req.params;

    const oldInvite = await InviteToken.findById(id);

    if (!oldInvite) {
      return res.status(404).json({
        success: false,
        message: 'Invite token not found'
      });
    }

    // Revoke old invite jika masih pending
    if (oldInvite.status === 'pending') {
      await oldInvite.revoke(req.user._id);
    }

    // Generate new token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const newInvite = await InviteToken.create({
      token,
      email: oldInvite.email,
      role: oldInvite.role,
      expiresAt,
      createdBy: req.user._id
    });

    await newInvite.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Invite token resent successfully',
      data: {
        inviteToken: newInvite,
        inviteLink: `${process.env.FRONTEND_URL}/register/craftsman?token=${token}`
      }
    });
  } catch (error) {
    console.error('Resend invite error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend invite token',
      error: error.message
    });
  }
};

/**
 * @desc    Get all users (admin management)
 * @route   GET /api/admin/users
 * @access  Admin only
 */
exports.getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;

    // Build query
    const query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { storeName: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (page - 1) * limit;

    // Get users
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
};

/**
 * @desc    Get user statistics
 * @route   GET /api/admin/users/stats
 * @access  Admin only
 */
exports.getUserStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const statsObj = {
      total: 0,
      admin: 0,
      craftsman: 0,
      customer: 0
    };

    stats.forEach(stat => {
      statsObj[stat._id] = stat.count;
      statsObj.total += stat.count;
    });

    res.status(200).json({
      success: true,
      data: statsObj
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics',
      error: error.message
    });
  }
};
