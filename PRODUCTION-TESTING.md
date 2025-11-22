# Production Testing Guide

## ✅ Status Deployment

### Backend (Heroku)
- **URL**: https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com
- **Status**: ✅ Server running (MongoDB connected)
- **Socket.IO**: ✅ Enabled
- **MongoDB**: ObjectRocket addon (requires authentication setup)

### Frontend (Vercel)
- **URL**: https://kriya-quest-dashboard.vercel.app  
- **Status**: ✅ Deployed

---

## 🔧 Setup MongoDB Authentication (REQUIRED)

Backend logs menunjukkan error: `❌ Error: Command find requires authentication`

### Fix MongoDB Authentication:

1. **Buka ObjectRocket Dashboard:**
   ```bash
   heroku addons:open objectrocket --app kriya-quest-backend
   ```

2. **Create Database User:**
   - Di ObjectRocket dashboard → **Users** tab
   - Click "Add User"
   - Set username (contoh: `kriyaadmin`)
   - Set password (contoh: `KriyaQuest2024!`)
   - Grant role: `readWrite` pada database `kriyaquest`

3. **Update Connection String di Heroku:**
   ```bash
   heroku config:set MONGODB_URI="mongodb://USERNAME:PASSWORD@iad2-c18-1.mongo.objectrocket.com:52367,iad2-c18-2.mongo.objectrocket.com:52367,iad2-c18-0.mongo.objectrocket.com:52367/kriyaquest?replicaSet=de05c5f2fa984a01af6b482a046275a7&ssl=true" --app kriya-quest-backend
   ```
   
   Ganti `USERNAME` dan `PASSWORD` dengan user yang dibuat di step 2.

4. **Verify Deployment:**
   ```bash
   heroku logs --tail --app kriya-quest-backend
   ```
   
   Should see: `✅ MongoDB Connected` tanpa error authentication.

---

## 🚀 Quick Production Test

### 1. Test Backend API Health
```bash
# Test basic endpoint
curl https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/

# Expected output:
# {"success":true,"message":"Kriya-Quest API Server","version":"1.1.0"}
```

### 2. Create Admin Account (via Heroku CLI)
```bash
heroku run npm run create-admin --app kriya-quest-backend
```

Follow prompts untuk create admin user.

### 3. Test Frontend Login
1. Open https://kriya-quest-dashboard.vercel.app/login
2. Login dengan admin credentials yang baru dibuat
3. Navigate ke Admin Dashboard
4. Check stats & invite management

### 4. Test Admin → Generate Invite
1. Login sebagai admin
2. Go to **Invite Management** (`/admin/invites`)
3. Click "Generate Invite"
4. Copy invite link
5. Verify invite token di list

### 5. Test Craftsman Registration (Invite-based)
1. Logout dari admin
2. Open invite link di new incognito window atau paste token di `/register/craftsman?token=XXX`
3. Fill registration form:
   - Name
   - Email
   - Password
   - Phone
   - Store name
   - Location
4. Submit → Should show success message
5. Login dengan craftsman credentials

### 6. Test Product Creation
1. Login sebagai craftsman
2. Navigate to **Products** page
3. Click "Tambah Produk"
4. Fill form (upload image optional karena Heroku ephemeral filesystem)
5. Submit → Product created
6. Verify product appears in list

### 7. Test Socket.IO Connection
1. Open browser DevTools (F12) → Console tab
2. Login ke dashboard
3. Check console logs untuk: `Socket connected` atau similar
4. Open 2 browser windows (Admin + Craftsman)
5. Create order atau update status → should see real-time notifications

### 8. Test Payment Flow (Requires Midtrans Setup)

**Setup Midtrans Sandbox Keys:**
```bash
heroku config:set MIDTRANS_SERVER_KEY=SB-Mid-server-YOUR_KEY MIDTRANS_CLIENT_KEY=SB-Mid-client-YOUR_KEY --app kriya-quest-backend
```

Get keys dari: https://dashboard.midtrans.com (Sandbox mode)

**Test payment:**
1. Simulate order creation via API (use Postman):
   ```
   POST https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/orders
   Headers: { Authorization: Bearer YOUR_TOKEN }
   Body: {
     "buyerId": "CUSTOMER_USER_ID",
     "products": [{"productId": "PRODUCT_ID", "quantity": 1}]
   }
   ```

2. Login sebagai customer di dashboard
3. Go to My Orders
4. Click order → Order Confirm page
5. Click "Bayar Sekarang" → Midtrans payment page opens
6. Complete payment dengan test credentials
7. Click "Cek Status" → Order status updated

---

## 🐛 Common Issues

### Issue: MongoDB authentication error
**Error:** `Command find requires authentication`
**Fix:** Setup MongoDB user di ObjectRocket dashboard (see Setup section above)

### Issue: 500 Internal Server Error on API calls
**Fix:** Check Heroku logs:
```bash
heroku logs --tail --app kriya-quest-backend
```

### Issue: CORS errors di frontend
**Fix:** Verify `FRONTEND_URL` config var:
```bash
heroku config:get FRONTEND_URL --app kriya-quest-backend
# Should be: https://kriya-quest-dashboard.vercel.app
```

### Issue: Socket.IO tidak connect
**Fix:** 
- Check browser console errors
- Verify backend running: `heroku ps --app kriya-quest-backend`
- Check `BACKEND_URL` di frontend `.env`

### Issue: Payment tidak berjalan
**Fix:**
- Verify Midtrans keys configured di Heroku
- Check sandbox mode: `MIDTRANS_IS_PRODUCTION=false`
- Verify Midtrans account active

---

## 📊 Testing Checklist (Production)

- [ ] Backend API health check passed
- [ ] MongoDB authentication configured
- [ ] Admin account created via Heroku CLI
- [ ] Admin login works di dashboard
- [ ] Admin can generate invite tokens
- [ ] Craftsman registration via invite works
- [ ] Craftsman can create products
- [ ] Socket.IO connection established
- [ ] Real-time notifications appear
- [ ] Midtrans keys configured
- [ ] Payment link creation works
- [ ] Payment completion updates order status
- [ ] No errors di Heroku logs
- [ ] No CORS errors di browser console

---

## 🔍 Monitoring & Debugging

### View Live Logs:
```bash
heroku logs --tail --app kriya-quest-backend
```

### Check App Status:
```bash
heroku ps --app kriya-quest-backend
```

### Restart App (if needed):
```bash
heroku restart --app kriya-quest-backend
```

### Check Config Vars:
```bash
heroku config --app kriya-quest-backend
```

### Open Heroku Dashboard:
```bash
heroku open --app kriya-quest-backend
```

### Access Database (via Heroku CLI):
```bash
heroku run bash --app kriya-quest-backend
# Then inside dyno:
node -e "require('./config/database'); setTimeout(() => {}, 5000)"
```

---

## ✅ Next Steps After Testing

1. ✅ Fix any issues found
2. ✅ Setup Midtrans production keys (when ready for live)
3. ✅ Setup proper image storage (Cloudinary/S3)
4. ✅ Configure custom domain (optional)
5. ✅ Setup monitoring (Heroku metrics/New Relic)
6. ✅ Update documentation dengan test results

---

## 🎯 Production Readiness Checklist

- [ ] MongoDB authentication working
- [ ] All environment variables configured
- [ ] Admin account created
- [ ] Test data created (products, orders)
- [ ] Payment flow tested end-to-end
- [ ] Socket.IO real-time working
- [ ] WhatsApp notifications working (if Wablas token valid)
- [ ] Error handling tested
- [ ] CORS configured correctly
- [ ] SSL/HTTPS working
- [ ] No console errors
- [ ] Performance acceptable (<2s response time)

---

**Current Status:**
- ✅ Backend deployed & running
- ✅ Frontend deployed
- ⚠️ MongoDB needs authentication setup (PRIORITY)
- ⚠️ Midtrans keys need real sandbox keys
- ℹ️ Ready for testing setelah MongoDB auth configured

**Start Here:** Setup MongoDB authentication di ObjectRocket dashboard, then follow testing steps above.
