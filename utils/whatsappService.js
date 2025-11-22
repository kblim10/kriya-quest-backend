const axios = require('axios');

/**
 * Send WhatsApp Message via Wablas API
 * 
 * Setup di .env:
 * WABLAS_DOMAIN=https://console.wablas.com (atau domain khusus Anda)
 * WABLAS_TOKEN=your_wablas_token_here
 */

exports.sendWhatsAppMessage = async (phoneNumber, message) => {
  try {
    const domain = process.env.WABLAS_DOMAIN || 'https://console.wablas.com';
    const token = process.env.WABLAS_TOKEN;
    
    if (!token) {
      console.warn('⚠️  Wablas token not configured. Message not sent.');
      console.log(`📱 Would send to ${phoneNumber}: ${message}`);
      return { success: false, message: 'Wablas token not configured' };
    }
    
    // Format nomor HP untuk Wablas (62xxx tanpa + atau spasi)
    let formattedPhone = phoneNumber.replace(/\D/g, ''); // Hapus semua non-digit
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '62' + formattedPhone.substring(1); // 08xxx -> 628xxx
    } else if (!formattedPhone.startsWith('62')) {
      formattedPhone = '62' + formattedPhone; // xxx -> 62xxx
    }
    
    // Wablas API endpoint untuk send message
    const apiUrl = `${domain}/api/send-message`;
    
    // Kirim via Wablas API
    const response = await axios.post(apiUrl, {
      phone: formattedPhone,
      message: message
    }, {
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`✅ WhatsApp sent to ${formattedPhone} via Wablas`);
    return { success: true, data: response.data };
    
  } catch (error) {
    console.error(`❌ Wablas Error: ${error.message}`);
    if (error.response) {
      console.error(`Response: ${JSON.stringify(error.response.data)}`);
    }
    return { success: false, error: error.message };
  }
};

/**
 * Template Messages
 */

exports.sendOrderNotificationToCraftsman = async (craftsmanPhone, orderData) => {
  const message = `
🔔 *Pesanan Baru Masuk!*

Order ID: #${orderData.orderId}
Produk: ${orderData.productName}
Jumlah: ${orderData.quantity}
Total: Rp ${orderData.totalAmount.toLocaleString('id-ID')}

Status: Menunggu pembeli konfirmasi pengiriman

Lihat detail di dashboard:
${process.env.FRONTEND_URL}/craftsman/orders

---
Kriya-Quest Dashboard
  `.trim();
  
  return await exports.sendWhatsAppMessage(craftsmanPhone, message);
};

exports.sendOrderConfirmationToCustomer = async (customerPhone, orderData) => {
  const message = `
✅ *Pesanan Dikonfirmasi!*

Order #${orderData.orderId}
Status: Sedang Dikemas

Perajin: ${orderData.craftsmanName}
${orderData.shippingMethod === 'courier' ? `Alamat: ${orderData.shippingAddress}` : 'Metode: Pickup di Toko'}

Estimasi: 2-3 hari kerja

Tracking: ${process.env.FRONTEND_URL}/customer/orders

---
Terima kasih telah berbelanja di Kriya-Quest!
  `.trim();
  
  return await exports.sendWhatsAppMessage(customerPhone, message);
};

exports.sendShippingUpdateToCustomer = async (customerPhone, orderData) => {
  const message = `
📦 *Update Pengiriman*

Order #${orderData.orderId}
Status: ${orderData.status === 'shipped' ? 'Dikirim' : 'Siap Diambil'}

${orderData.resiNumber ? `No. Resi: ${orderData.resiNumber}\nKurir: ${orderData.courierName}` : 'Silakan ambil di toko'}

Tracking: ${process.env.FRONTEND_URL}/customer/orders

---
Kriya-Quest
  `.trim();
  
  return await exports.sendWhatsAppMessage(customerPhone, message);
};
