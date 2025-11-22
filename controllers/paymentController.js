const Order = require('../models/Order');
const { createTransaction, getTransactionStatus, verifyNotification } = require('../utils/midtransService');
const { emitToUser, NotificationEvents } = require('../config/socket');

/**
 * @desc    Create payment for order
 * @route   POST /api/payments/create
 * @access  Private (Customer)
 */
exports.createPayment = async (req, res) => {
  try {
    const { orderId } = req.body;

    // Get order
    const order = await Order.findOne({ orderId })
      .populate('buyer', 'name email phoneNumber')
      .populate('products.product', 'name price');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }

    // Check if user is the buyer
    if (order.buyer._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke order ini'
      });
    }

    // Check order status
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order sudah dibayar'
      });
    }

    // Prepare payment data
    const paymentData = {
      orderId: order.orderId,
      amount: order.totalAmount,
      customerName: order.buyer.name,
      customerEmail: order.buyer.email,
      customerPhone: order.buyer.phoneNumber,
      items: order.products.map(item => ({
        productId: item.product._id,
        productName: item.product.name,
        price: item.price,
        quantity: item.quantity
      }))
    };

    // Create Midtrans transaction
    const paymentResult = await createTransaction(paymentData);

    // Update order with payment data
    order.paymentData = {
      snapToken: paymentResult.token,
      redirectUrl: paymentResult.redirect_url,
      expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    };
    order.paymentStatus = 'pending';
    
    // Add timeline
    order.timeline.push({
      status: 'payment_created',
      date: new Date(),
      notes: 'Payment link generated',
      updatedBy: req.user.id
    });

    await order.save();

    // Emit real-time notification
    emitToUser(req.user.id, NotificationEvents.PAYMENT_PENDING, {
      orderId: order.orderId,
      amount: order.totalAmount,
      paymentUrl: paymentResult.redirect_url
    });

    res.status(200).json({
      success: true,
      message: 'Payment link created successfully',
      data: {
        orderId: order.orderId,
        snapToken: paymentResult.token,
        redirectUrl: paymentResult.redirect_url
      }
    });

  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment',
      error: error.message
    });
  }
};

/**
 * @desc    Handle Midtrans payment notification (webhook)
 * @route   POST /api/payments/notification
 * @access  Public (from Midtrans)
 */
exports.paymentNotification = async (req, res) => {
  try {
    const notification = req.body;

    // Verify notification
    const verifiedData = await verifyNotification(notification);

    // Find order
    const order = await Order.findOne({ orderId: verifiedData.orderId })
      .populate('buyer', 'name phoneNumber')
      .populate('products.productSnapshot.artisan', 'name phoneNumber');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update order based on payment status
    if (verifiedData.paymentStatus === 'success') {
      order.paymentStatus = 'paid';
      order.status = 'waiting_confirmation';
      order.paymentData.paidAt = new Date();
      order.paymentData.transactionId = verifiedData.orderId;
      order.paymentData.paymentType = verifiedData.paymentType;

      order.timeline.push({
        status: 'paid',
        date: new Date(),
        notes: `Payment successful via ${verifiedData.paymentType}`
      });

      // Emit real-time notification to buyer
      emitToUser(order.buyer._id, NotificationEvents.PAYMENT_SUCCESS, {
        orderId: order.orderId,
        amount: order.totalAmount
      });

      // Notify craftsman about new order
      if (order.products[0]?.productSnapshot?.artisan) {
        emitToUser(
          order.products[0].productSnapshot.artisan._id,
          NotificationEvents.ORDER_CREATED,
          {
            orderId: order.orderId,
            buyerName: order.buyer.name,
            totalAmount: order.totalAmount
          }
        );
      }

    } else if (verifiedData.paymentStatus === 'failed') {
      order.paymentStatus = 'failed';
      order.status = 'payment_failed';

      order.timeline.push({
        status: 'payment_failed',
        date: new Date(),
        notes: `Payment failed: ${verifiedData.transactionStatus}`
      });

      // Emit real-time notification
      emitToUser(order.buyer._id, NotificationEvents.PAYMENT_FAILED, {
        orderId: order.orderId,
        reason: verifiedData.transactionStatus
      });

    } else if (verifiedData.transactionStatus === 'pending') {
      order.paymentStatus = 'pending';

      order.timeline.push({
        status: 'payment_pending',
        date: new Date(),
        notes: `Payment pending via ${verifiedData.paymentType}`
      });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Notification processed'
    });

  } catch (error) {
    console.error('Payment notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process notification',
      error: error.message
    });
  }
};

/**
 * @desc    Check payment status
 * @route   GET /api/payments/status/:orderId
 * @access  Private
 */
exports.checkPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({ orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tidak ditemukan'
      });
    }

    // Check if user has access to this order
    if (order.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke order ini'
      });
    }

    // Get status from Midtrans if payment is still pending
    let midtransStatus = null;
    if (order.paymentStatus === 'pending' && order.paymentData.snapToken) {
      try {
        midtransStatus = await getTransactionStatus(orderId);
      } catch (err) {
        console.error('Failed to get Midtrans status:', err);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        orderId: order.orderId,
        paymentStatus: order.paymentStatus,
        orderStatus: order.status,
        amount: order.totalAmount,
        paymentData: order.paymentData,
        midtransStatus
      }
    });

  } catch (error) {
    console.error('Check payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check payment status',
      error: error.message
    });
  }
};
