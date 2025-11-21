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
const upload = require('../middleware/upload');

// Public routes (untuk game)
router.get('/', getProducts);
router.get('/:id', getProduct);

// Protected routes (Craftsman only)
router.post('/', protect, authorize('craftsman'), upload.single('image'), createProduct);
router.put('/:id', protect, authorize('craftsman'), upload.single('image'), updateProduct);
router.delete('/:id', protect, authorize('craftsman'), deleteProduct);

// Admin routes (untuk approve produk)
router.put('/:id/status', protect, authorize('craftsman'), updateProductStatus);

module.exports = router;
