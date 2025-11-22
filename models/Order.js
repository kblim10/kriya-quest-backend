const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true,
    required: true
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Buyer wajib diisi']
  },
  products: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true
    },
    productSnapshot: {
      // Snapshot data produk saat order dibuat (untuk history)
      name: String,
      imageUrl: String,
      artisan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      artisanName: String
    }
  }],
  totalAmount: {
    type: Number,
    required: [true, 'Total amount wajib diisi'],
    min: 0
  },
  status: {
    type: String,
    enum: [
      'waiting_payment',       // Menunggu pembayaran (NEW)
      'waiting_confirmation',  // Order baru dari game, menunggu konfirmasi web
      'pending',               // Sudah dikonfirmasi, menunggu perajin proses
      'processing',            // Perajin sedang kemas
      'shipped',               // Dikirim via kurir
      'ready_for_pickup',      // Siap diambil di toko
      'completed',             // Selesai (barang diterima/diambil)
      'cancelled',             // Dibatalkan
      'payment_failed',        // Pembayaran gagal (NEW)
      'payment_expired'        // Pembayaran kadaluarsa (NEW)
    ],
    default: 'waiting_payment'
  },
  shippingMethod: {
    type: String,
    enum: ['courier', 'pickup'],
    default: null // Diisi saat konfirmasi
  },
  shippingAddress: {
    // Diisi saat konfirmasi (jika courier)
    recipientName: String,
    phone: String,
    fullAddress: String,
    district: String,
    city: { type: String, default: 'Bandar Lampung' },
    province: { type: String, default: 'Lampung' },
    postalCode: String,
    notes: String
  },
  courierName: {
    type: String, // JNE, JNT, SiCepat, dll
    enum: ['JNE', 'JNT', 'SiCepat', 'Pos Indonesia', 'Lainnya', null],
    default: null
  },
  resiNumber: {
    type: String, // Diisi perajin saat status 'shipped'
    default: null
  },
  timeline: [{
    status: {
      type: String,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    },
    notes: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  
  // Payment Info
  paymentMethod: {
    type: String,
    enum: ['midtrans', 'game_coin', 'cash_on_delivery'],
    default: 'midtrans'
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'pending', 'paid', 'failed', 'expired'],
    default: 'unpaid'
  },
  paymentData: {
    snapToken: String,         // Midtrans Snap token
    redirectUrl: String,       // Midtrans payment URL
    transactionId: String,     // Midtrans transaction ID
    paymentType: String,       // credit_card, bank_transfer, etc
    paidAt: Date,              // Waktu pembayaran sukses
    expiredAt: Date            // Waktu kadaluarsa
  },
  
  // Notes
  customerNotes: String,
  craftsmanNotes: String,
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Auto-generate orderId sebelum save
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderId) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderId = `ORD-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

// Index untuk query
orderSchema.index({ buyer: 1, status: 1 });
orderSchema.index({ 'products.productSnapshot.artisan': 1 });
orderSchema.index({ orderId: 1 });

module.exports = mongoose.model('Order', orderSchema);
