const midtransClient = require('midtrans-client');

/**
 * Initialize Midtrans Snap API
 */
const snap = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY
});

/**
 * Create payment transaction
 * @param {Object} orderData - Order data
 * @returns {Promise<Object>} - Snap token and redirect URL
 */
const createTransaction = async (orderData) => {
  try {
    const {
      orderId,
      amount,
      customerName,
      customerEmail,
      customerPhone,
      items
    } = orderData;

    const parameter = {
      transaction_details: {
        order_id: orderId,
        gross_amount: amount
      },
      customer_details: {
        first_name: customerName,
        email: customerEmail,
        phone: customerPhone
      },
      item_details: items.map(item => ({
        id: item.productId,
        price: item.price,
        quantity: item.quantity,
        name: item.productName
      })),
      callbacks: {
        finish: `${process.env.FRONTEND_URL}/customer/orders/${orderId}/payment-success`,
        error: `${process.env.FRONTEND_URL}/customer/orders/${orderId}/payment-failed`,
        pending: `${process.env.FRONTEND_URL}/customer/orders/${orderId}/payment-pending`
      }
    };

    const transaction = await snap.createTransaction(parameter);
    
    return {
      success: true,
      token: transaction.token,
      redirect_url: transaction.redirect_url
    };

  } catch (error) {
    console.error('Midtrans create transaction error:', error);
    throw new Error(error.message || 'Failed to create payment transaction');
  }
};

/**
 * Get transaction status from Midtrans
 * @param {String} orderId - Order ID
 * @returns {Promise<Object>} - Transaction status
 */
const getTransactionStatus = async (orderId) => {
  try {
    const statusResponse = await snap.transaction.status(orderId);
    
    return {
      success: true,
      order_id: statusResponse.order_id,
      transaction_status: statusResponse.transaction_status,
      payment_type: statusResponse.payment_type,
      gross_amount: statusResponse.gross_amount,
      transaction_time: statusResponse.transaction_time,
      fraud_status: statusResponse.fraud_status
    };

  } catch (error) {
    console.error('Midtrans get status error:', error);
    throw new Error(error.message || 'Failed to get transaction status');
  }
};

/**
 * Cancel transaction
 * @param {String} orderId - Order ID
 * @returns {Promise<Object>} - Cancellation result
 */
const cancelTransaction = async (orderId) => {
  try {
    const cancelResponse = await snap.transaction.cancel(orderId);
    
    return {
      success: true,
      order_id: cancelResponse.order_id,
      status_code: cancelResponse.status_code,
      status_message: cancelResponse.status_message
    };

  } catch (error) {
    console.error('Midtrans cancel transaction error:', error);
    throw new Error(error.message || 'Failed to cancel transaction');
  }
};

/**
 * Verify notification from Midtrans webhook
 * @param {Object} notificationJson - Notification payload
 * @returns {Object} - Verified notification data
 */
const verifyNotification = async (notificationJson) => {
  try {
    const statusResponse = await snap.transaction.notification(notificationJson);
    
    const {
      order_id,
      transaction_status,
      fraud_status,
      payment_type,
      gross_amount
    } = statusResponse;

    let paymentStatus = 'pending';

    if (transaction_status === 'capture') {
      if (fraud_status === 'accept') {
        paymentStatus = 'success';
      }
    } else if (transaction_status === 'settlement') {
      paymentStatus = 'success';
    } else if (transaction_status === 'cancel' ||
               transaction_status === 'deny' ||
               transaction_status === 'expire') {
      paymentStatus = 'failed';
    } else if (transaction_status === 'pending') {
      paymentStatus = 'pending';
    }

    return {
      orderId: order_id,
      transactionStatus: transaction_status,
      fraudStatus: fraud_status,
      paymentType: payment_type,
      grossAmount: gross_amount,
      paymentStatus
    };

  } catch (error) {
    console.error('Midtrans verify notification error:', error);
    throw new Error(error.message || 'Failed to verify notification');
  }
};

/**
 * Map transaction status to order status
 * @param {String} transactionStatus - Midtrans transaction status
 * @returns {String} - Order status
 */
const mapTransactionStatusToOrderStatus = (transactionStatus) => {
  const statusMap = {
    'capture': 'paid',
    'settlement': 'paid',
    'pending': 'waiting_payment',
    'deny': 'payment_failed',
    'expire': 'payment_expired',
    'cancel': 'cancelled'
  };

  return statusMap[transactionStatus] || 'waiting_payment';
};

module.exports = {
  createTransaction,
  getTransactionStatus,
  cancelTransaction,
  verifyNotification,
  mapTransactionStatusToOrderStatus
};
