const Product = require('../models/Product');
const { deleteFile } = require('../utils/cloudinaryService');

// @desc    Get all products (with filters)
// @route   GET /api/products
// @access  Public (for game) / Private (for craftsman)
exports.getProducts = async (req, res, next) => {
  try {
    const { status, category, artisan, search } = req.query;
    
    const filter = {};
    
    // Filter by status (for game: only 'active')
    if (status) {
      filter.status = status;
    } else if (!artisan) {
      // Default untuk game: hanya tampilkan produk aktif
      filter.status = 'active';
    }
    
    // Filter by category
    if (category) {
      filter.category = category;
    }
    
    // Filter by artisan (untuk dashboard perajin)
    if (artisan) {
      filter.artisan = artisan;
    }
    
    // Search by name or description
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const products = await Product.find(filter)
      .populate('artisan', 'name storeName phoneNumber gameLocation')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('artisan', 'name storeName phoneNumber gameLocation realLocation gpsCoordinates');
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }
    
    res.status(200).json({
      success: true,
      data: product
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Craftsman only)
exports.createProduct = async (req, res, next) => {
  try {
    // Set artisan dari user yang login
    req.body.artisan = req.user.id;
    
    // Set default status
    req.body.status = 'pending_approval';
    
    // Jika ada file upload dari Cloudinary
    if (req.file) {
      req.body.imageUrl = req.file.path; // Cloudinary URL
      req.body.imagePublicId = req.file.filename; // For deletion later
    }
    
    const product = await Product.create(req.body);
    
    res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan. Menunggu approval admin.',
      data: product
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Craftsman only - own products)
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }
    
    // Check ownership
    if (product.artisan.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk update produk ini'
      });
    }
    
    // Jika ada file upload baru dari Cloudinary
    if (req.file) {
      // Delete old image if exists
      if (product.imagePublicId) {
        await deleteFile(product.imagePublicId);
      }
      req.body.imageUrl = req.file.path;
      req.body.imagePublicId = req.file.filename;
    }
    
    product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Produk berhasil diupdate',
      data: product
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Craftsman only - own products)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }
    
    // Check ownership
    if (product.artisan.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk hapus produk ini'
      });
    }
    
    await product.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Produk berhasil dihapus'
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Update product status (Admin/System only)
// @route   PUT /api/products/:id/status
// @access  Private (Admin)
exports.updateProductStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }
    
    res.status(200).json({
      success: true,
      message: `Status produk diubah menjadi ${status}`,
      data: product
    });
    
  } catch (error) {
    next(error);
  }
};
