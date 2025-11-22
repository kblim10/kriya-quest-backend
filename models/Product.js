const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama produk wajib diisi'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Harga produk wajib diisi'],
    min: 0
  },
  stock: {
    type: Number,
    required: [true, 'Stok produk wajib diisi'],
    min: 0,
    default: 0
  },
  description: {
    type: String,
    required: [true, 'Deskripsi produk wajib diisi']
  },
  category: {
    type: String,
    required: [true, 'Kategori produk wajib diisi'],
    enum: ['Kerajinan Tangan', 'Batik & Tekstil', 'Keramik & Gerabah', 'Anyaman', 'Aksesoris', 'Makanan & Minuman']
  },
  imageUrl: {
    type: String,
    default: 'https://via.placeholder.com/300'
  },
  imagePublicId: {
    type: String // Cloudinary public_id for deletion
  },
  artisan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Artisan/Perajin wajib diisi']
  },
  status: {
    type: String,
    enum: ['pending_approval', 'in_3d_modeling', 'active', 'inactive'],
    default: 'pending_approval'
  },
  
  // Game Integration - 3D Model URL (opsional)
  model3dUrl: {
    type: String
  },
  model3dPublicId: {
    type: String // Cloudinary public_id for 3D model
  },
  
  // Statistics
  totalSold: {
    type: Number,
    default: 0
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index untuk search dan filter
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ artisan: 1, status: 1 });

module.exports = mongoose.model('Product', productSchema);
