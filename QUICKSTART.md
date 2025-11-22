# Kriya-Quest Quick Start Guide

Complete setup guide untuk development & production deployment.

---

## 📋 Prerequisites

- Node.js 18.x
- MongoDB Atlas account
- Git
- Heroku CLI (untuk deployment)
- Vercel CLI (untuk frontend deployment)

---

## 🚀 Phase 1 & 2: Complete Setup

### 1. Backend Setup

```bash
cd "d:\backend kriya quest"

# Install dependencies
npm install

# IMPORTANT: Install new dependencies for Phase 2
npm install socket.io@^4.7.5 midtrans-client@^1.3.1
```

### 2. Environment Configuration

Copy `.env.example` to `.env` dan isi:

```env
# Server
NODE_ENV=development
PORT=5000
BACKEND_URL=http://localhost:5000

# CORS
FRONTEND_URL=http://localhost:5173
GAME_URL=http://localhost:3000

# MongoDB Atlas (REQUIRED)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/kriyaquest

# JWT
JWT_SECRET=your_super_secret_key_min_32_characters
JWT_EXPIRE=30d

# WhatsApp (Wablas)
WABLAS_DOMAIN=https://bdg.wablas.com
WABLAS_TOKEN=your_wablas_token

# Midtrans Payment Gateway (REQUIRED for Phase 2)
MIDTRANS_SERVER_KEY=your_server_key
MIDTRANS_CLIENT_KEY=your_client_key
MIDTRANS_IS_PRODUCTION=false
```

### 3. Create Admin Account

```bash
npm run create-admin

# Follow prompts:
# Name: Admin Kriya Quest
# Email: admin@kriyaquest.com
# Phone: 08123456789
# Password: ******* (min 6 characters)
```

### 4. Run Backend Server

```bash
npm run dev

# Check console output:
# ✅ MongoDB Connected
# 🔌 Socket.IO initialized
# 🚀 Kriya-Quest API Server
```

### 5. Frontend Setup

```bash
cd "d:\web kriya quest"

# Install dependencies
npm install

# Install Socket.IO client for Phase 2
npm install socket.io-client

# Run development server
npm run dev

# Open: http://localhost:5173
```

---

## 🔐 Testing Authentication Flow

### 1. Admin Login

```
URL: http://localhost:5173/login
Email: admin@kriyaquest.com
Password: (your admin password)

→ Redirects to: /admin/dashboard
```

### 2. Generate Craftsman Invite

```
1. Admin Dashboard → Manage Invites
2. Click "Generate New Invite"
3. Enter: craftsman@example.com
4. Expiry: 7 days
5. Copy invite link
```

### 3. Craftsman Registration

```
1. Open invite link in browser
2. System validates token
3. Fill registration form:
   - Name, Password, Phone
   - Store Name, Category, Description
   - Game Location, Real Address, GPS
4. Submit → Account created
5. Login → /craftsman/dashboard
```

---

## 💳 Testing Payment Flow (Phase 2)

### 1. Setup Midtrans Sandbox

1. Register: https://dashboard.sandbox.midtrans.com
2. Get credentials: Settings → Access Keys
3. Copy Server Key & Client Key to `.env`

### 2. Set Webhook URL

In Midtrans Dashboard:
```
Settings → Configuration → Payment Notification URL:
http://localhost:5000/api/payments/notification

(For production: https://kriya-quest-backend-xxx.herokuapp.com/api/payments/notification)
```

### 3. Create Test Order

**Via Postman:**
```http
POST http://localhost:5000/api/orders
Content-Type: application/json

{
  "buyerId": "customer_user_id",
  "products": [
    {
      "productId": "product_id_here",
      "quantity": 1
    }
  ]
}
```

### 4. Generate Payment

```http
POST http://localhost:5000/api/payments/create
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "orderId": "ORD-00001"
}

Response:
{
  "snapToken": "xxx-xxx-xxx",
  "redirectUrl": "https://app.sandbox.midtrans.com/snap/..."
}
```

### 5. Complete Payment

1. Open `redirectUrl` in browser
2. Use test card:
   ```
   Card: 4811 1111 1111 1114
   Exp: 01/25
   CVV: 123
   ```
3. Complete payment
4. Midtrans sends webhook → Backend updates order
5. Customer receives real-time notification

---

## 🔌 Testing Real-time Notifications

### 1. Open Multiple Browser Windows

- Window 1: Customer (http://localhost:5173 - customer login)
- Window 2: Craftsman (http://localhost:5173 - craftsman login)
- Window 3: Backend logs (terminal)

### 2. Trigger Events

**When customer pays order:**
```
Backend logs:
  ✅ Payment verified
  📤 Emitted 'payment:success' to customer
  📤 Emitted 'order:created' to craftsman

Customer browser:
  🔔 Payment successful notification

Craftsman browser:
  🔔 New order notification
```

---

## 📦 Deployment to Production

### Backend (Heroku)

```bash
cd "d:\backend kriya quest"

# Login to Heroku
heroku login

# Create app (if not exists)
heroku create kriya-quest-backend

# Set environment variables
heroku config:set NODE_ENV=production -a kriya-quest-backend
heroku config:set MONGODB_URI=your_mongodb_atlas_uri -a kriya-quest-backend
heroku config:set JWT_SECRET=your_production_secret -a kriya-quest-backend
heroku config:set FRONTEND_URL=https://kriya-quest-dashboard.vercel.app -a kriya-quest-backend
heroku config:set WABLAS_DOMAIN=https://bdg.wablas.com -a kriya-quest-backend
heroku config:set WABLAS_TOKEN=your_wablas_token -a kriya-quest-backend
heroku config:set MIDTRANS_SERVER_KEY=your_production_key -a kriya-quest-backend
heroku config:set MIDTRANS_CLIENT_KEY=your_production_key -a kriya-quest-backend
heroku config:set MIDTRANS_IS_PRODUCTION=true -a kriya-quest-backend

# Deploy
git add .
git commit -m "Phase 1 & 2: Admin panel + Payment integration"
git push heroku main

# Create admin account on production
heroku run node scripts/createAdmin.js -a kriya-quest-backend
```

### Frontend (Vercel)

```bash
cd "d:\web kriya quest"

# Login to Vercel
vercel login

# Deploy
vercel --prod

# Set environment variables in Vercel Dashboard:
# VITE_API_URL=https://kriya-quest-backend-xxx.herokuapp.com
```

### Update Midtrans Webhook (Production)

```
Midtrans Dashboard → Settings → Configuration
Payment Notification URL:
https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/payments/notification
```

---

## 🧪 Testing Checklist

### Phase 1: Admin & Invites
- [ ] Create admin account via CLI
- [ ] Admin login successful
- [ ] Generate invite token
- [ ] Copy invite link
- [ ] Validate invite token (API endpoint)
- [ ] Craftsman registration via invite
- [ ] Craftsman login successful
- [ ] Admin can view invite statistics
- [ ] Admin can revoke pending invites

### Phase 2: Payment & Real-time
- [ ] Install Socket.IO dependencies
- [ ] Socket.IO connection established
- [ ] Create payment link
- [ ] Complete payment (Sandbox)
- [ ] Webhook received and processed
- [ ] Order status updated correctly
- [ ] Real-time notification to customer
- [ ] Real-time notification to craftsman
- [ ] Payment status check working

---

## 🐛 Common Issues

### Issue: npm install fails (PowerShell execution policy)
**Solution:**
```powershell
node -e "require('child_process').execSync('npm install', {stdio: 'inherit'})"
```

### Issue: Socket.IO not connecting
**Check:**
- CORS settings in `server.js`
- `FRONTEND_URL` in `.env`
- Firewall not blocking port 5000

### Issue: Midtrans webhook not received
**Check:**
- Webhook URL configured in Midtrans dashboard
- Backend is publicly accessible (use ngrok for local testing)
- Check Midtrans transaction logs

### Issue: Database connection fails
**Check:**
- MongoDB Atlas IP whitelist (add 0.0.0.0/0 for development)
- Connection string format
- Database user credentials

---

## 📚 Documentation Reference

- **Phase 1:** `PHASE1-IMPLEMENTATION.md` - Admin & Invite system
- **Phase 2:** `PHASE2-IMPLEMENTATION.md` - Payment & Real-time
- **API Docs:** `README.md` - Complete API reference
- **Deployment:** `DEPLOYMENT.md` - Production deployment guide

---

## 🎯 Current Status

✅ **Phase 1 Complete:** Admin panel, Invite-based registration  
✅ **Phase 2 Complete:** Payment gateway, Real-time notifications

🔜 **Phase 3 Next:** Game integration, Coin tracking, WebSocket game-backend  
🔜 **Phase 4 Next:** Cloudinary file storage, 3D models

---

## 📞 Support

**Backend Issues:**
```bash
# Check logs
heroku logs --tail -a kriya-quest-backend

# Check config
heroku config -a kriya-quest-backend
```

**Database Issues:**
- MongoDB Atlas Dashboard: https://cloud.mongodb.com
- Check connection logs
- Verify user permissions

**Payment Issues:**
- Midtrans Dashboard: https://dashboard.midtrans.com
- Check transaction logs
- Verify webhook configuration

---

**Last Updated:** November 22, 2025  
**Version:** 1.1.0 - Phase 1 & 2 Complete
