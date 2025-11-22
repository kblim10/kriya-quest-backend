const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStatus
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { uploadProductImage } = require('../utils/cloudinaryService');

// Public routes (untuk game)
router.get('/', getProducts);
router.get('/:id', getProduct);

// Protected routes (Craftsman only) - using Cloudinary upload
router.post('/', protect, authorize('craftsman'), uploadProductImage.single('image'), createProduct);
router.put('/:id', protect, authorize('craftsman'), uploadProductImage.single('image'), updateProduct);
router.delete('/:id', protect, authorize('craftsman'), deleteProduct);

// Admin routes (untuk approve produk)
router.put('/:id/status', protect, authorize('craftsman'), updateProductStatus);

module.exports = router;
