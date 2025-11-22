const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { sendOrderNotificationToCraftsman, sendOrderConfirmationToCustomer, sendShippingUpdateToCustomer } = require('../utils/whatsappService');
const { emitToUser, emitToRole, NotificationEvents } = require('../config/socket');

// @desc    Create order from game (status: waiting_confirmation)
// @route   POST /api/orders
// @access  Public/Private (dari game Godot)
exports.createOrder = async (req, res, next) => {
  try {
    const { buyerId, products } = req.body;
    
    if (!products || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Produk tidak boleh kosong'
      });
    }
    
    // Validate buyer
    const buyer = await User.findById(buyerId);
    if (!buyer || buyer.role !== 'customer') {
      return res.status(400).json({
        success: false,
        message: 'Buyer tidak valid'
      });
    }
    
    // Prepare order products dengan snapshot data
    let totalAmount = 0;
    const orderProducts = [];
    
    for (const item of products) {
      const product = await Product.findById(item.productId).populate('artisan');
      
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Produk ${item.productId} tidak ditemukan`
        });
      }
      
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Stok ${product.name} tidak mencukupi`
        });
      }
      
      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;
      
      orderProducts.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price,
        productSnapshot: {
          name: product.name,
          imageUrl: product.imageUrl,
          artisan: product.artisan._id,
          artisanName: product.artisan.storeName || product.artisan.name
        }
      });
      
      // Kurangi stok
      product.stock -= item.quantity;
      product.totalSold += item.quantity;
      await product.save();
    }
    
    // Create order dengan status waiting_confirmation
    const order = await Order.create({
      buyer: buyerId,
      products: orderProducts,
      totalAmount,
      status: 'waiting_confirmation',
      timeline: [{
        status: 'waiting_confirmation',
        date: new Date(),
        notes: 'Order dibuat dari game. Menunggu konfirmasi pengiriman di web.'
      }]
    });
    
    // Populate data untuk response
    await order.populate('buyer', 'name email phoneNumber');
    await order.populate('products.product');
    
    // Kirim notifikasi WhatsApp ke perajin
    for (const item of orderProducts) {
      const artisan = await User.findById(item.productSnapshot.artisan);
      if (artisan && artisan.phoneNumber) {
        await sendOrderNotificationToCraftsman(artisan.phoneNumber, {
          orderId: order.orderId,
          productName: item.productSnapshot.name,
          quantity: item.quantity,
          totalAmount: order.totalAmount
        });
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Order berhasil dibuat. Silakan konfirmasi pengiriman di web.',
      data: order
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm order (pilih kurir/pickup + isi alamat)
// @route   PUT /api/orders/:id/confirm
// @access  Private (Customer only)
exports.confirmOrder = async (req, res, next) => {
  try {
    const { shippingMethod, shippingAddress, customerNotes } = req.body;
    
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name phoneNumber')
      .populate('products.product');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }
    
    // Check ownership
    if (order.buyer._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses ke order ini'
      });
    }
    
    // Check status
    if (order.status !== 'waiting_confirmation') {
      return res.status(400).json({
        success: false,
        message: 'Order sudah dikonfirmasi sebelumnya'
      });
    }
    
    // Validate shipping method
    if (!['courier', 'pickup'].includes(shippingMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Shipping method harus courier atau pickup'
      });
    }
    
    // Jika courier, wajib ada shipping address
    if (shippingMethod === 'courier' && !shippingAddress) {
      return res.status(400).json({
        success: false,
        message: 'Shipping address wajib diisi untuk metode courier'
      });
    }
    
    // Update order
    order.shippingMethod = shippingMethod;
    if (shippingMethod === 'courier') {
      order.shippingAddress = shippingAddress;
    }
    order.customerNotes = customerNotes;
    order.status = 'pending';
    
    // Add timeline
    order.timeline.push({
      status: 'pending',
      date: new Date(),
      notes: `Konfirmasi pengiriman: ${shippingMethod === 'courier' ? 'Dikirim via kurir' : 'Pickup di toko'}`,
      updatedBy: req.user.id
    });
    
    await order.save();
    
    // Kirim notifikasi WhatsApp ke customer
    const artisan = await User.findById(order.products[0].productSnapshot.artisan);
    await sendOrderConfirmationToCustomer(order.buyer.phoneNumber, {
      orderId: order.orderId,
      craftsmanName: artisan.storeName || artisan.name,
      shippingMethod,
      shippingAddress: shippingMethod === 'courier' ? `${shippingAddress.fullAddress}, ${shippingAddress.district}` : null
    });
    
    res.status(200).json({
      success: true,
      message: 'Order berhasil dikonfirmasi. Menunggu perajin memproses.',
      data: order
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get my orders (Customer)
// @route   GET /api/orders/my-orders
// @access  Private (Customer)
exports.getMyOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    
    const filter = { buyer: req.user.id };
    
    if (status) {
      filter.status = status;
    }
    
    const orders = await Order.find(filter)
      .populate('products.product')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get store orders (Craftsman - orders yang berisi produk mereka)
// @route   GET /api/orders/store-orders
// @access  Private (Craftsman)
exports.getStoreOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    
    // Find orders yang mengandung produk dari artisan ini
    const filter = {
      'products.productSnapshot.artisan': req.user.id
    };
    
    if (status) {
      filter.status = status;
    }
    
    const orders = await Order.find(filter)
      .populate('buyer', 'name email phoneNumber')
      .populate('products.product')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Admin only)
// @route   GET /api/orders
// @access  Private (Admin)
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    
    const filter = {};
    
    if (status) {
      filter.status = status;
    }
    
    const orders = await Order.find(filter)
      .populate('buyer', 'name email phoneNumber')
      .populate('products.product')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order detail
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name email phoneNumber')
      .populate('products.product')
      .populate('timeline.updatedBy', 'name');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }
    
    // Check access (buyer atau artisan yang punya produk di order ini)
    const isBuyer = order.buyer._id.toString() === req.user.id;
    const isArtisan = order.products.some(
      item => item.productSnapshot.artisan.toString() === req.user.id
    );
    
    if (!isBuyer && !isArtisan) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses ke order ini'
      });
    }
    
    res.status(200).json({
      success: true,
      data: order
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (Craftsman)
// @route   PUT /api/orders/:id/status
// @access  Private (Craftsman)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, resiNumber, courierName, notes } = req.body;
    
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'phoneNumber');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }
    
    // Check access (harus artisan yang punya produk di order ini)
    const isArtisan = order.products.some(
      item => item.productSnapshot.artisan.toString() === req.user.id
    );
    
    if (!isArtisan) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk update order ini'
      });
    }
    
    // Validate status transition
    const allowedStatuses = ['pending', 'processing', 'shipped', 'ready_for_pickup', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status tidak valid'
      });
    }
    
    // Jika status shipped, wajib ada resi
    if (status === 'shipped' && !resiNumber) {
      return res.status(400).json({
        success: false,
        message: 'Nomor resi wajib diisi untuk status shipped'
      });
    }
    
    // Update order
    order.status = status;
    if (resiNumber) order.resiNumber = resiNumber;
    if (courierName) order.courierName = courierName;
    if (notes) order.craftsmanNotes = notes;
    
    // Add timeline
    order.timeline.push({
      status,
      date: new Date(),
      notes: notes || `Status diubah menjadi ${status}`,
      updatedBy: req.user.id
    });
    
    await order.save();
    
    // Kirim notifikasi WhatsApp ke customer jika shipped/ready
    if (['shipped', 'ready_for_pickup'].includes(status)) {
      await sendShippingUpdateToCustomer(order.buyer.phoneNumber, {
        orderId: order.orderId,
        status: status,
        resiNumber: order.resiNumber,
        courierName: order.courierName
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Status order berhasil diupdate',
      data: order
    });
    
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private (Customer or Craftsman)
exports.cancelOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }
    
    // Check access
    const isBuyer = order.buyer.toString() === req.user.id;
    const isArtisan = order.products.some(
      item => item.productSnapshot.artisan.toString() === req.user.id
    );
    
    if (!isBuyer && !isArtisan) {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses untuk cancel order ini'
      });
    }
    
    // Hanya bisa cancel jika status masih pending atau waiting_confirmation
    if (!['waiting_confirmation', 'pending'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Order tidak bisa dibatalkan karena sudah diproses'
      });
    }
    
    // Kembalikan stok produk
    for (const item of order.products) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock += item.quantity;
        product.totalSold -= item.quantity;
        await product.save();
      }
    }
    
    // Update status
    order.status = 'cancelled';
    order.timeline.push({
      status: 'cancelled',
      date: new Date(),
      notes: `Dibatalkan: ${reason || 'Tidak ada alasan'}`,
      updatedBy: req.user.id
    });
    
    await order.save();
    
    res.status(200).json({
      success: true,
      message: 'Order berhasil dibatalkan',
      data: order
    });
    
  } catch (error) {
    next(error);
  }
};
