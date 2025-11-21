const User = require('../models/User');

// @desc    Get all stores (untuk game map)
// @route   GET /api/stores
// @access  Public
exports.getAllStores = async (req, res, next) => {
  try {
    const stores = await User.find({ role: 'craftsman' })
      .select('name storeName storeCategory storeDescription gameLocation realLocation district gpsCoordinates openHours phoneNumber')
      .sort({ storeName: 1 });
    
    res.status(200).json({
      success: true,
      count: stores.length,
      data: stores
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get single store detail
// @route   GET /api/stores/:id
// @access  Public
exports.getStore = async (req, res, next) => {
  try {
    const store = await User.findById(req.params.id)
      .select('name storeName storeCategory storeDescription gameLocation realLocation district gpsCoordinates openHours phoneNumber');
    
    if (!store || store.role !== 'craftsman') {
      return res.status(404).json({
        success: false,
        message: 'Store tidak ditemukan'
      });
    }
    
    res.status(200).json({
      success: true,
      data: store
    });
    
  } catch (error) {
    next(error);
  }
};
