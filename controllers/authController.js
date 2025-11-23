const User = require('../models/User');
const InviteToken = require('../models/InviteToken');
const { generateToken } = require('../utils/jwtUtils');

// @desc    Register new customer (Game integration only)
// @route   POST /api/auth/register
// @access  Public (Game only)
// @note    Craftsman registration requires invite token - use /api/auth/register/craftsman
exports.register = async (req, res, next) => {
  try {
    const { 
      name, email, password, phoneNumber, role,
      // Customer fields  
      gameUsername
    } = req.body;
    
    // Only allow customer registration via this endpoint
    if (role !== 'customer') {
      return res.status(400).json({
        success: false,
        message: 'This endpoint is for customer registration only. Craftsman registration requires an invite token.'
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      });
    }
    
    // Prepare customer data
    const userData = {
      name,
      email,
      password,
      phoneNumber,
      role: 'customer',
      gameUsername: gameUsername || email.split('@')[0]
    };
    
    // Create user
    const user = await User.create(userData);
    
    // Generate token
    const token = generateToken(user._id, user.role);
    
    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: {
        token,
        user: user.getPublicProfile()
      }
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email dan password wajib diisi'
      });
    }
    
    // Find user (include password untuk compare)
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      });
    }
    
    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      });
    }
    
    // Generate token
    const token = generateToken(user._id, user.role);
    
    res.status(200).json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: user.getPublicProfile()
      }
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.status(200).json({
      success: true,
      data: user
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    // Prevent email update
    if (req.body.email) {
      return res.status(400).json({
        success: false,
        message: 'Email tidak dapat diubah'
      });
    }

    const fieldsToUpdate = {
      name: req.body.name,
      phoneNumber: req.body.phoneNumber
    };
    
    // Craftsman can update store info
    if (req.user.role === 'craftsman') {
      if (req.body.storeName) fieldsToUpdate.storeName = req.body.storeName;
      if (req.body.storeCategory) fieldsToUpdate.storeCategory = req.body.storeCategory;
      if (req.body.storeDescription) fieldsToUpdate.storeDescription = req.body.storeDescription;
      if (req.body.gameLocation) fieldsToUpdate.gameLocation = req.body.gameLocation;
      if (req.body.realLocation) fieldsToUpdate.realLocation = req.body.realLocation;
      if (req.body.district) fieldsToUpdate.district = req.body.district;
      if (req.body.gpsCoordinates) fieldsToUpdate.gpsCoordinates = req.body.gpsCoordinates;
      if (req.body.openHours) fieldsToUpdate.openHours = req.body.openHours;
    }
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Profil berhasil diupdate',
      data: user
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Add saved address (Customer only)
// @route   POST /api/auth/addresses
// @access  Private (Customer)
exports.addAddress = async (req, res, next) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Hanya customer yang bisa menambah alamat'
      });
    }
    
    const user = await User.findById(req.user.id);
    
    const newAddress = {
      id: `ADDR-${user.savedAddresses.length + 1}`,
      ...req.body,
      isDefault: user.savedAddresses.length === 0 // First address is default
    };
    
    user.savedAddresses.push(newAddress);
    await user.save();
    
    res.status(201).json({
      success: true,
      message: 'Alamat berhasil ditambahkan',
      data: user.savedAddresses
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Update saved address
// @route   PUT /api/auth/addresses/:addressId
// @access  Private (Customer)
exports.updateAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const addressIndex = user.savedAddresses.findIndex(addr => addr.id === req.params.addressId);
    
    if (addressIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Alamat tidak ditemukan'
      });
    }
    
    user.savedAddresses[addressIndex] = {
      ...user.savedAddresses[addressIndex].toObject(),
      ...req.body
    };
    
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Alamat berhasil diupdate',
      data: user.savedAddresses
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Delete saved address
// @route   DELETE /api/auth/addresses/:addressId
// @access  Private (Customer)
exports.deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    user.savedAddresses = user.savedAddresses.filter(addr => addr.id !== req.params.addressId);
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Alamat berhasil dihapus',
      data: user.savedAddresses
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Validate invite token
// @route   GET /api/auth/validate-invite/:token
// @access  Public
exports.validateInviteToken = async (req, res, next) => {
  try {
    const { token } = req.params;

    const inviteToken = await InviteToken.findOne({ token })
      .populate('createdBy', 'name email');

    if (!inviteToken) {
      return res.status(404).json({
        success: false,
        message: 'Invalid invite token'
      });
    }

    // Check if token is valid
    if (!inviteToken.isValid()) {
      return res.status(400).json({
        success: false,
        message: `Invite token is ${inviteToken.status}`,
        status: inviteToken.status
      });
    }

    res.status(200).json({
      success: true,
      message: 'Invite token is valid',
      data: {
        email: inviteToken.email,
        role: inviteToken.role,
        expiresAt: inviteToken.expiresAt,
        createdBy: inviteToken.createdBy
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Register craftsman with invite token
// @route   POST /api/auth/register/craftsman
// @access  Public (with valid invite token)
exports.registerCraftsman = async (req, res, next) => {
  try {
    const { 
      token,
      name, email, password, phoneNumber,
      storeName, storeCategory, storeDescription, 
      gameLocation, realLocation, district, 
      gpsCoordinates, openHours
    } = req.body;

    // Validate invite token
    const inviteToken = await InviteToken.findOne({ token });

    if (!inviteToken) {
      return res.status(404).json({
        success: false,
        message: 'Invalid invite token'
      });
    }

    if (!inviteToken.isValid()) {
      return res.status(400).json({
        success: false,
        message: `Invite token is ${inviteToken.status}. Please contact admin for a new invite.`,
        status: inviteToken.status
      });
    }

    // Check if email matches invite
    if (email.toLowerCase() !== inviteToken.email) {
      return res.status(400).json({
        success: false,
        message: 'Email does not match the invite token'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      });
    }

    // Prepare craftsman data
    const userData = {
      name,
      email: email.toLowerCase(),
      password,
      phoneNumber,
      role: 'craftsman',
      storeName,
      storeCategory: storeCategory || 'Kerajinan Tangan',
      storeDescription,
      gameLocation,
      realLocation,
      district: district || 'Tanjung Karang Pusat',
      gpsCoordinates,
      openHours: openHours || 'Senin-Jumat: 09:00-17:00'
    };

    // Create user
    const user = await User.create(userData);

    // Mark invite token as used
    await inviteToken.markAsUsed(user._id);

    // Generate JWT token
    const jwtToken = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'Registrasi craftsman berhasil',
      data: {
        token: jwtToken,
        user: user.getPublicProfile()
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Create admin user (one-time setup)
// @route   POST /api/auth/create-admin
// @access  Public (with secret key)
exports.createAdmin = async (req, res, next) => {
  try {
    const { name, email, password, phoneNumber, secretKey } = req.body;
    
    // Verify secret key
    const ADMIN_SECRET = process.env.ADMIN_CREATE_SECRET || 'kriya-quest-admin-secret-2024';
    if (secretKey !== ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: 'Invalid secret key'
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      });
    }
    
    // Create admin user
    const admin = await User.create({
      name,
      email,
      password,
      phoneNumber,
      role: 'admin'
    });
    
    // Generate token
    const token = generateToken(admin._id, admin.role);
    
    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      data: {
        token,
        user: admin.getPublicProfile()
      }
    });
    
  } catch (error) {
    next(error);
  }
};


