const User = require('../models/User');
const { generateToken } = require('../utils/jwtUtils');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { 
      name, email, password, phoneNumber, role,
      // Craftsman fields
      storeName, storeCategory, storeDescription, gameLocation, realLocation, district, gpsCoordinates, openHours,
      // Customer fields  
      gameUsername
    } = req.body;
    
    // Validasi role
    if (!['craftsman', 'customer'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role harus craftsman atau customer'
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
    
    // Prepare user data
    const userData = {
      name,
      email,
      password,
      phoneNumber,
      role
    };
    
    // Add craftsman-specific fields
    if (role === 'craftsman') {
      userData.storeName = storeName;
      userData.storeCategory = storeCategory;
      userData.storeDescription = storeDescription;
      userData.gameLocation = gameLocation;
      userData.realLocation = realLocation;
      userData.district = district;
      userData.gpsCoordinates = gpsCoordinates;
      userData.openHours = openHours;
    }
    
    // Add customer-specific fields
    if (role === 'customer') {
      userData.gameUsername = gameUsername || email.split('@')[0];
    }
    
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
