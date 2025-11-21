const axios = require('axios');

/**
 * Send WhatsApp Message via API
 * Provider: Bisa pakai Fonnte, Wablas, Twilio, atau WhatsApp Cloud API
 * 
 * Setup di .env:
 * WHATSAPP_API_URL=https://api.fonnte.com/send
 * WHATSAPP_API_KEY=your_api_key_here
 */

exports.sendWhatsAppMessage = async (phoneNumber, message) => {
  try {
    const apiUrl = process.env.WHATSAPP_API_URL;
    const apiKey = process.env.WHATSAPP_API_KEY;
    
    if (!apiUrl || !apiKey) {
      console.warn('⚠️  WhatsApp API not configured. Message not sent.');
      console.log(`📱 Would send to ${phoneNumber}: ${message}`);
      return { success: false, message: 'WhatsApp API not configured' };
    }
    
    // Format nomor HP (pastikan pakai format internasional)
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+62${phoneNumber.replace(/^0/, '')}`;
    
    // Kirim via API (contoh untuk Fonnte)
    const response = await axios.post(apiUrl, {
      target: formattedPhone,
      message: message,
      countryCode: '62'
    }, {
      headers: {
        'Authorization': apiKey
      }
    });
    
    console.log(`✅ WhatsApp sent to ${formattedPhone}`);
    return { success: true, data: response.data };
    
  } catch (error) {
    console.error(`❌ WhatsApp Error: ${error.message}`);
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
