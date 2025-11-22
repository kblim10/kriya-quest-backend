# Phase 2: Real-time & Payment Integration - Implementation Guide

## ✅ Completed Features

### Backend Changes

#### 1. **Socket.IO Real-time System**
- ✅ Socket.IO server integration (`config/socket.js`)
  - Room-based targeting (user rooms, role rooms)
  - Connection/disconnection handling
  - Event broadcasting utilities

**Key Functions:**
```javascript
emitToUser(userId, event, data)    // Send to specific user
emitToRole(role, event, data)      // Send to all users with role
broadcast(event, data)             // Send to all connected clients
```

**Events:**
- `order:created` - New order notification
- `order:confirmed` - Order confirmed by customer
- `order:updated` - Order status update
- `payment:success` - Payment successful
- `payment:failed` - Payment failed
- `payment:pending` - Payment pending

#### 2. **Payment Gateway - Midtrans**
- ✅ Midtrans client integration (`utils/midtransService.js`)
  - Create payment transaction (Snap API)
  - Get transaction status
  - Cancel transaction
  - Verify webhook notifications
  - Status mapping

**Key Functions:**
```javascript
createTransaction(orderData)       // Generate Snap token & payment URL
getTransactionStatus(orderId)      // Check payment status from Midtrans
verifyNotification(payload)        // Process webhook from Midtrans
```

#### 3. **Updated Models**
- ✅ `Order` model - Payment tracking fields
  ```javascript
  paymentMethod: 'midtrans' | 'game_coin' | 'cash_on_delivery'
  paymentStatus: 'unpaid' | 'pending' | 'paid' | 'failed' | 'expired'
  paymentData: {
    snapToken, redirectUrl, transactionId, 
    paymentType, paidAt, expiredAt
  }
  ```
  
- ✅ New order statuses:
  - `waiting_payment` - Menunggu pembayaran
  - `payment_failed` - Pembayaran gagal
  - `payment_expired` - Pembayaran kadaluarsa

#### 4. **New Controllers**
- ✅ `paymentController.js`
  - `createPayment` - Generate payment link
  - `paymentNotification` - Handle Midtrans webhook
  - `checkPaymentStatus` - Check payment status

#### 5. **New Routes**
- ✅ `paymentRoutes.js`
  ```
  POST   /api/payments/create              - Create payment (Customer)
  POST   /api/payments/notification        - Midtrans webhook (Public)
  GET    /api/payments/status/:orderId     - Check payment status
  ```

#### 6. **Updated Server**
- ✅ `server.js`
  - HTTP server creation for Socket.IO
  - Socket.IO initialization
  - Payment routes registration

#### 7. **Dependencies Added**
- ✅ `socket.io@^4.7.5` - Real-time WebSocket
- ✅ `midtrans-client@^1.3.1` - Payment gateway

---

## 🔄 Payment Flow

### Customer Checkout Flow:

```
1. Customer creates order in game
   └─> POST /api/orders (status: waiting_payment, paymentStatus: unpaid)

2. Customer clicks "Pay Now" button
   └─> POST /api/payments/create
       └─> Midtrans generates Snap token
       └─> Order updated with snapToken & redirectUrl
       └─> Real-time event: payment:pending

3. Customer redirected to Midtrans payment page
   └─> Opens in webview/browser
   └─> Customer selects payment method (Bank Transfer, E-wallet, CC, etc)
   └─> Customer completes payment

4. Midtrans sends webhook to backend
   └─> POST /api/payments/notification
       └─> Verify notification
       └─> Update order status:
           ├─> Success: paymentStatus = 'paid', status = 'waiting_confirmation'
           ├─> Failed: paymentStatus = 'failed', status = 'payment_failed'
           └─> Pending: paymentStatus = 'pending'
       └─> Real-time notifications:
           ├─> payment:success → Customer
           ├─> order:created → Craftsman
           └─> payment:failed → Customer (if failed)

5. Customer returns to app
   └─> Frontend checks payment status
   └─> GET /api/payments/status/:orderId
   └─> Show appropriate message
```

---

## 🔌 Socket.IO Integration

### Server Side (Backend):

**Connection:**
```javascript
// User joins their own room
socket.emit('join', userId);

// User joins role room
socket.emit('join_role', 'customer'); // or 'craftsman', 'admin'
```

**Emit Events:**
```javascript
const { emitToUser, NotificationEvents } = require('../config/socket');

// Notify specific user
emitToUser(userId, NotificationEvents.ORDER_CREATED, {
  orderId: 'ORD-00001',
  message: 'New order received!'
});

// Notify all users with role
emitToRole('craftsman', NotificationEvents.ORDER_CREATED, {
  orderId: 'ORD-00001'
});
```

### Client Side (Frontend):

**Setup (to be implemented):**
```javascript
import { io } from 'socket.io-client';

const socket = io(process.env.VITE_API_URL);

// Join rooms on connection
socket.on('connect', () => {
  const user = JSON.parse(localStorage.getItem('user'));
  socket.emit('join', user._id);
  socket.emit('join_role', user.role);
});

// Listen for events
socket.on('order:created', (data) => {
  console.log('New order:', data);
  // Show notification to user
});

socket.on('payment:success', (data) => {
  console.log('Payment successful:', data);
  // Redirect to success page
});
```

---

## 📊 Environment Variables

Add to `.env`:

```env
# Payment Gateway - Midtrans
MIDTRANS_SERVER_KEY=your_server_key_here
MIDTRANS_CLIENT_KEY=your_client_key_here
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_API_URL=https://app.sandbox.midtrans.com/snap/v1/transactions
```

### Getting Midtrans Credentials:

1. Register at https://dashboard.midtrans.com
2. Choose Sandbox (testing) or Production
3. Go to Settings → Access Keys
4. Copy Server Key and Client Key
5. Paste into `.env`

**Sandbox Test Cards:**
```
Card Number: 4811 1111 1111 1114
Exp Date: 01/25
CVV: 123
```

---

## 🧪 Testing Guide

### 1. Test Socket.IO Connection

```bash
# Run backend
cd "d:\backend kriya quest"
npm install socket.io midtrans-client
npm run dev

# Check console for:
# 🔌 Socket.IO initialized
```

### 2. Test Payment Creation

**Request:**
```http
POST http://localhost:5000/api/payments/create
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "orderId": "ORD-00001"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment link created successfully",
  "data": {
    "orderId": "ORD-00001",
    "snapToken": "xxxx-xxxx-xxxx",
    "redirectUrl": "https://app.sandbox.midtrans.com/snap/v3/redirection/xxxx"
  }
}
```

### 3. Test Payment Webhook

Midtrans akan automatically send webhook ke:
```
POST http://your-backend-url/api/payments/notification
```

**Simulate webhook (for testing):**
```http
POST http://localhost:5000/api/payments/notification
Content-Type: application/json

{
  "transaction_status": "settlement",
  "order_id": "ORD-00001",
  "gross_amount": "100000.00",
  "payment_type": "bank_transfer"
}
```

### 4. Test Real-time Notification

Open 2 browser windows:
1. Customer window (logged in as customer)
2. Craftsman window (logged in as craftsman)

**When customer pays:**
- Customer receives `payment:success` event
- Craftsman receives `order:created` event

---

## 🚀 Deployment Notes

### Heroku Deployment:

```bash
# Set config vars
heroku config:set MIDTRANS_SERVER_KEY=your_key -a kriya-quest-backend
heroku config:set MIDTRANS_CLIENT_KEY=your_key -a kriya-quest-backend
heroku config:set MIDTRANS_IS_PRODUCTION=false -a kriya-quest-backend

# Deploy
git add .
git commit -m "Phase 2: Add payment & real-time features"
git push heroku main
```

### Midtrans Webhook Configuration:

1. Login to Midtrans Dashboard
2. Go to Settings → Configuration
3. Set Payment Notification URL:
   ```
   https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/payments/notification
   ```
4. Save

---

## 📝 API Endpoints Summary

### Payment Endpoints:

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/payments/create` | Customer | Generate payment link |
| POST | `/api/payments/notification` | Public | Midtrans webhook |
| GET | `/api/payments/status/:orderId` | Private | Check payment status |

### Real-time Events:

| Event | Direction | Description |
|-------|-----------|-------------|
| `order:created` | Server → Client | New order notification |
| `order:confirmed` | Server → Client | Order confirmed |
| `order:updated` | Server → Client | Order status changed |
| `payment:success` | Server → Client | Payment successful |
| `payment:failed` | Server → Client | Payment failed |
| `payment:pending` | Server → Client | Payment pending |

---

## 🔧 Troubleshooting

### Socket.IO not connecting:
- Check CORS settings in `server.js`
- Verify `FRONTEND_URL` in `.env`
- Check browser console for errors

### Payment creation fails:
- Verify Midtrans credentials in `.env`
- Check Midtrans API status
- Review error logs in console

### Webhook not received:
- Verify webhook URL in Midtrans dashboard
- Check if server is publicly accessible
- Review Midtrans transaction logs

---

## 📦 Next Steps (Phase 3)

1. **Game Integration:**
   - Customer sync from Godot
   - Coin transaction tracking
   - WebSocket game-backend communication

2. **Frontend Socket.IO Client:**
   - Setup Socket.IO client in React
   - Real-time notification UI
   - Toast notifications

3. **Product Approval Workflow:**
   - Admin approve/reject products
   - Real-time notification to craftsmen

4. **File Storage (Phase 4):**
   - Cloudinary integration
   - Product image upload
   - 3D model storage

---

## 📞 Support & Resources

- **Midtrans Docs:** https://docs.midtrans.com
- **Socket.IO Docs:** https://socket.io/docs/v4/
- **Midtrans Sandbox:** https://simulator.sandbox.midtrans.com/

---

**Last Updated:** November 22, 2025  
**Version:** 1.1.0 - Phase 2 Complete  
**Next:** Phase 3 - Game Integration
