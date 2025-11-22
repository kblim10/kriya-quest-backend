# Testing Guide - Kriya Quest Backend

## ⚠️ Prerequisites

### 1. MongoDB Setup (REQUIRED)
**Backend membutuhkan MongoDB untuk berjalan.** Pilih salah satu:

#### Option A: MongoDB Atlas (Cloud - Recommended) ☁️
1. Buat akcount gratis di [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Create new cluster (pilih FREE tier M0)
3. Setup Database Access → Add Database User (username & password)
4. Setup Network Access → Add IP Address (pilih "Allow access from anywhere" untuk testing: `0.0.0.0/0`)
5. Get connection string: Cluster → Connect → Connect your application → Copy connection string
   - Format: `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/kriyaquest?retryWrites=true&w=majority`
6. Update `d:\backend kriya quest\.env`:
   ```env
   MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/kriyaquest?retryWrites=true&w=majority
   ```

#### Option B: MongoDB Local (Advanced) 💻
1. Download & install [MongoDB Community Server](https://www.mongodb.com/try/download/community)
2. Start MongoDB service:
   ```powershell
   # Windows (run as Administrator)
   net start MongoDB
   ```
3. `.env` sudah configured untuk local: `mongodb://localhost:27017/kriyaquest`

### 2. Midtrans Sandbox Account (For Payment Testing)
1. Register di [Midtrans Dashboard](https://dashboard.midtrans.com/register)
2. Get Sandbox credentials:
   - Settings → Access Keys → Copy **Server Key** dan **Client Key**
3. Update `.env`:
   ```env
   MIDTRANS_SERVER_KEY=your_sandbox_server_key
   MIDTRANS_CLIENT_KEY=your_sandbox_client_key
   MIDTRANS_IS_PRODUCTION=false
   ```

---

## 🚀 Testing Steps

### Step 1: Install Dependencies
```powershell
# Backend
cd "d:\backend kriya quest"
npm install

# Frontend (terminal baru)
cd "d:\web kriya quest"
npm install
```

### Step 2: Configure Environment Variables
1. Edit `d:\backend kriya quest\.env`
2. **WAJIB update** `MONGODB_URI` dengan connection string valid
3. (Optional) Update `MIDTRANS_SERVER_KEY` & `MIDTRANS_CLIENT_KEY` untuk payment testing

### Step 3: Start Backend Server
```powershell
cd "d:\backend kriya quest"
npm run dev
```

**Expected Output:**
```
🚀 Kriya-Quest API Server
📡 Running on port 5000
🌍 Environment: development
✅ Server started successfully!
✅ MongoDB Connected: kriyaquest
```

❌ **Jika error**: `MongoDB Connection Error` → MongoDB belum configured (lihat Prerequisites)

### Step 4: Create Admin Account
```powershell
# Terminal baru (backend harus running)
cd "d:\backend kriya quest"
npm run create-admin
```

Follow prompts untuk membuat admin user.

### Step 5: Start Frontend
```powershell
cd "d:\web kriya quest"
npm run dev
```

Browser akan auto-open ke `http://localhost:5173`

---

## 🧪 Manual Testing Checklist

### 1. Authentication & Admin Flow
- [ ] Login sebagai admin di `http://localhost:5173/login`
- [ ] Admin Dashboard: Lihat stats (users, invites, orders)
- [ ] Navigate ke **Invite Management** (`/admin/invites`)
- [ ] Generate invite token baru
- [ ] Copy invite link

### 2. Craftsman Registration (Invite-based)
- [ ] Logout dari admin
- [ ] Buka invite link di browser (atau navigate ke `/register/craftsman?token=xxx`)
- [ ] Fill craftsman registration form
- [ ] Submit → Success message
- [ ] Login sebagai craftsman

### 3. Product Management (Craftsman)
- [ ] Navigate ke **Products** page
- [ ] Click "Tambah Produk"
- [ ] Fill form (nama, deskripsi, harga, stok, kategori)
- [ ] Upload gambar (optional)
- [ ] Submit → Product created
- [ ] Verify product appears in list
- [ ] Edit product → Update berhasil
- [ ] View product detail

### 4. Order Creation (Simulated from Game)
Gunakan Postman atau `curl` untuk simulate order dari game:

```bash
# POST http://localhost:5000/api/orders
# Body (JSON):
{
  "buyerId": "USER_CUSTOMER_ID_FROM_DB",
  "products": [
    {
      "productId": "PRODUCT_ID_FROM_DB",
      "quantity": 2
    }
  ]
}
```

Expected: Order created dengan status `waiting_confirmation`

### 5. Payment Flow (Customer)
- [ ] Login sebagai customer (register via game atau manual di DB)
- [ ] Navigate ke **My Orders** (`/customer/orders`)
- [ ] Click order yang `waiting_confirmation`
- [ ] Navigate to confirm page (`/customer/orders/:orderId/confirm`)
- [ ] Click **"Bayar Sekarang"**
- [ ] Midtrans payment page terbuka di tab baru
- [ ] Complete payment di Midtrans Sandbox:
   - Pilih payment method (e.g., GoPay, Bank Transfer)
   - Use test credentials dari [Midtrans Testing Guide](https://docs.midtrans.com/docs/testing-payment-on-sandbox)
- [ ] Return to app → Click **"Cek Status"**
- [ ] Order status updated ke `paid`

### 6. Real-time Notifications (Socket.IO)
- [ ] Buka 2 browser windows: Admin & Craftsman
- [ ] Login ke masing-masing role
- [ ] Buat order baru (simulate via API)
- [ ] **Expected**: 
   - Craftsman browser menampilkan toast notification: "Pesanan baru diterima"
   - Admin browser (jika listen) menampilkan update
- [ ] Complete payment
- [ ] **Expected**: 
   - Customer browser: Toast "Pembayaran berhasil!"
   - Craftsman browser: Toast "Pesanan baru harus diproses"

### 7. Order Processing (Craftsman)
- [ ] Login as craftsman
- [ ] Navigate to **Orders** page
- [ ] View order yang sudah `paid`
- [ ] Update status ke `processing`
- [ ] Add resi number (if courier)
- [ ] Update status ke `shipped` atau `ready_for_pickup`
- [ ] Verify customer receives WhatsApp notification (if configured)

---

## 🐛 Common Issues & Solutions

### Issue: MongoDB Connection Error
**Error**: `querySrv ENOTFOUND` atau `connection refused`

**Solution**:
1. Verify MongoDB Atlas IP whitelist includes `0.0.0.0/0`
2. Check connection string format correct
3. Verify username/password tidak ada special characters (escape jika ada)
4. Test connection: `mongosh "YOUR_CONNECTION_STRING"`

### Issue: Payment tidak berjalan
**Error**: `Midtrans error` atau payment page tidak terbuka

**Solution**:
1. Verify `MIDTRANS_SERVER_KEY` & `MIDTRANS_CLIENT_KEY` sudah diisi
2. Check `MIDTRANS_IS_PRODUCTION=false` (sandbox mode)
3. Verify Midtrans account active di sandbox

### Issue: Socket.IO tidak connect
**Error**: Console warning: `Socket connection failed`

**Solution**:
1. Verify backend running di port 5000
2. Check CORS settings di `server.js`
3. Clear browser cache & reload
4. Check browser console untuk error details

### Issue: npm install error
**Error**: `EBADENGINE` atau version mismatch

**Solution**:
- Ignore warning (app tetap berjalan di Node 24.x meski specified 18.x)
- Or downgrade Node ke v18 via `nvm use 18` (if nvm installed)

---

## ✅ Testing Completion Checklist

- [ ] All npm packages installed successfully
- [ ] Backend server starts without MongoDB errors
- [ ] Frontend dev server running
- [ ] Admin login works
- [ ] Admin can generate invites
- [ ] Craftsman dapat register dengan invite token
- [ ] Craftsman dapat create/edit/delete products
- [ ] Order creation via API works
- [ ] Payment creation returns Midtrans link
- [ ] Payment completion updates order status
- [ ] Socket.IO notifications muncul di browser
- [ ] Order status update by craftsman works
- [ ] No console errors di browser atau terminal

---

## 📊 Test Results Summary

Fill setelah testing:

```
Testing Date: ___________
MongoDB Setup: [ ] Atlas [ ] Local
Midtrans Setup: [ ] Yes [ ] No

Results:
✅ Backend API: ___/___
✅ Frontend UI: ___/___
✅ Payment Flow: ___/___
✅ Socket.IO: ___/___
✅ WhatsApp: ___/___

Issues Found:
1. _______________________
2. _______________________
3. _______________________
```

---

## 🚀 Next Steps After Testing

1. Fix any bugs found during testing
2. Update `README.md` dengan testing results
3. Deploy ke production (Heroku backend + Vercel frontend)
4. Update production `.env` variables
5. Test production deployment
6. Update `DEPLOYMENT.md` jika ada perubahan

---

**Need Help?** Check:
- Backend logs: `d:\backend kriya quest\` terminal output
- Frontend console: Browser DevTools (F12) → Console tab
- MongoDB logs: Atlas Dashboard → Metrics
- Midtrans logs: Dashboard → Transactions
