# Setup MongoDB ObjectRocket di Heroku

## Cara Mendapatkan Connection String dari ObjectRocket

### Via Heroku CLI:

```bash
heroku config --app kriya-quest-backend
```

Cari variable:
- `OBJECTROCKET_URL` atau
- `MONGODB_URI`

### Via Heroku Dashboard:

1. Buka https://dashboard.heroku.com/apps/kriya-quest-backend
2. Klik tab **Settings**
3. Klik **Reveal Config Vars**
4. Cari `OBJECTROCKET_URL` atau `MONGODB_URI`
5. Copy value-nya

### Via ObjectRocket Dashboard:

1. Buka https://dashboard.heroku.com/apps/kriya-quest-backend
2. Klik tab **Resources**
3. Klik **ObjectRocket for MongoDB**
4. Akan redirect ke ObjectRocket dashboard
5. Lihat **Connection String**

---

## Format Connection String ObjectRocket

Biasanya seperti ini:

```
mongodb://username:password@iad2-c12-0.mongo.objrct.com:12345,iad2-c12-1.mongo.objrct.com:12345/database?replicaSet=xxx
```

Atau:

```
mongodb+srv://username:password@cluster.objrct.com/database?retryWrites=true&w=majority
```

---

## Test Connection String Lokal

Sebelum deploy, test dulu connection string di local:

1. Copy connection string dari Heroku
2. Paste ke `.env`:
   ```env
   MONGODB_URI=mongodb://username:password@...
   ```
3. Run server lokal:
   ```bash
   npm run dev
   ```
4. Cek console:
   ```
   ✅ MongoDB Connected: iad2-c12-0.mongo.objrct.com
   ```

Jika muncul error:
- ❌ Authentication failed → Username/password salah
- ❌ Connection timeout → IP belum di-whitelist (cek ObjectRocket dashboard)
- ❌ Database not found → Nama database salah

---

## Whitelist IP untuk Development

ObjectRocket perlu IP whitelisting:

1. Buka ObjectRocket Dashboard
2. Klik **Security** atau **IP Whitelist**
3. Add IP:
   - Development: IP publik Anda (cari di https://whatismyip.com)
   - Production: Heroku IP sudah otomatis di-whitelist

---

## Connection String di Production (Heroku)

Heroku akan otomatis inject environment variable dari ObjectRocket add-on.

Backend code sudah di-setup untuk baca dari:
```javascript
const mongoUri = process.env.MONGODB_URI || process.env.OBJECTROCKET_URL;
```

Jadi tidak perlu set manual di Heroku Config Vars (sudah otomatis).

---

## Monitoring Database

### Via Heroku CLI:

```bash
# Check add-on info
heroku addons:info objectrocket

# Open ObjectRocket dashboard
heroku addons:open objectrocket
```

### Via ObjectRocket Dashboard:

- Database size usage
- Connection count
- Query performance
- Backup status

---

## Backup & Restore

ObjectRocket 5GB Flash WiredTiger plan include automatic backups.

Check backup status:
1. Open ObjectRocket dashboard
2. Navigate to **Backups** tab
3. See backup schedule & retention

Manual backup via `mongodump` (jika diperlukan):
```bash
mongodump --uri="mongodb://username:password@host:port/database"
```

---

## Troubleshooting

### Error: MongoNetworkError
**Penyebab:** IP tidak di-whitelist
**Solusi:** Tambahkan IP di ObjectRocket Security settings

### Error: Authentication failed
**Penyebab:** Username/password salah
**Solusi:** 
- Reset password di ObjectRocket dashboard
- Update connection string di Heroku config vars

### Error: Database full
**Penyebab:** Storage 5GB sudah penuh
**Solusi:**
- Delete old data
- Upgrade plan di Heroku Resources

### Slow queries
**Solusi:**
- Create indexes untuk query yang sering dipanggil
- Check di ObjectRocket Performance tab

---

## Indexes yang Dibutuhkan (Optional - untuk optimize performance)

Setelah deploy, buat indexes via MongoDB shell atau code:

```javascript
// User indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });

// Product indexes
db.products.createIndex({ artisan: 1, status: 1 });
db.products.createIndex({ status: 1 });
db.products.createIndex({ name: "text", description: "text" });

// Order indexes
db.orders.createIndex({ buyer: 1, status: 1 });
db.orders.createIndex({ orderId: 1 }, { unique: true });
db.orders.createIndex({ "products.productSnapshot.artisan": 1 });
db.orders.createIndex({ createdAt: -1 });
```

Atau via Mongoose (sudah ada di models):
```javascript
// Indexes sudah didefinisikan di:
// - models/User.js
// - models/Product.js
// - models/Order.js
```

Indexes akan otomatis dibuat saat aplikasi pertama kali connect ke database.

---

**ObjectRocket MongoDB siap digunakan untuk production!** 🚀

---

## 🔴 ISSUE: Manual Admin Creation Required

### Problem
MongoDB user `kblim` tidak punya write permission ke database. Error saat create admin:
```
Error: Command find requires authentication
```

### Root Cause
User `kblim` hanya punya read permission atau tidak ada access ke database `kriya-quest`.

---

## ✅ Solution 1: Manual Insert via ObjectRocket Dashboard

### Step 1: Generate Password Hash

Buka PowerShell di project folder:
```powershell
cd "d:\backend kriya quest"
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('AdminKriya2024!', 10));"
```

Output contoh:
```
$2a$10$8K1p/a0dL0nAqyY/RrkwveHs687p8J8rJU5lREMOvr8L9hOCHsyZu
```

### Step 2: Access ObjectRocket Dashboard

1. Buka: https://dashboard.heroku.com/apps/kriya-quest-backend
2. Tab **Resources**
3. Klik **ObjectRocket for MongoDB** addon
4. Akan redirect ke ObjectRocket console

### Step 3: Insert Admin Document

1. Di ObjectRocket console, klik **Browser** atau **Collections**
2. Select database: `kriya-quest`
3. Select collection: `users`
4. Click **"Insert Document"** atau **"Add Document"**
5. Paste JSON ini (ganti password hash dengan hasil Step 1):

```json
{
  "name": "Admin Kriya Quest",
  "email": "admin@kriyaquest.com",
  "password": "$2a$10$8K1p/a0dL0nAqyY/RrkwveHs687p8J8rJU5lREMOvr8L9hOCHsyZu",
  "phoneNumber": "+6281234567890",
  "role": "admin",
  "createdAt": {"$date": "2025-11-23T00:00:00.000Z"},
  "updatedAt": {"$date": "2025-11-23T00:00:00.000Z"}
}
```

6. Click **Save** atau **Insert**

### Step 4: Test Login

```powershell
$body = @{email='admin@kriyaquest.com'; password='AdminKriya2024!'} | ConvertTo-Json
Invoke-RestMethod -Uri "https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/auth/login" -Method Post -Body $body -ContentType "application/json" | ConvertTo-Json -Depth 5
```

Expected response:
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "name": "Admin Kriya Quest",
      "email": "admin@kriyaquest.com",
      "role": "admin"
    }
  }
}
```

---

## ✅ Solution 2: Fix Database Permissions (Recommended)

Jika punya akses ke ObjectRocket ACL/Users settings:

### Option A: Grant Permission ke User `kblim`

1. Login ObjectRocket console
2. Navigate to **ACL** atau **Users** section
3. Find user: `kblim`
4. Edit permissions:
   - Database: `kriya-quest`
   - Role: `readWrite` atau `dbOwner`
5. Save changes

Setelah itu, bisa create admin via API:
```powershell
$body = @{
  name='Admin Kriya Quest'
  email='admin@kriyaquest.com'
  password='AdminKriya2024!'
  phoneNumber='+6281234567890'
  secretKey='kriya-quest-admin-secret-2024'
} | ConvertTo-Json

Invoke-RestMethod -Uri "https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/auth/create-admin" -Method Post -Body $body -ContentType "application/json"
```

### Option B: Create New Database User

1. Create new MongoDB user:
   - Username: `kriyaquest_app`
   - Password: `<generate_strong_password>`
   - Database: `kriya-quest`
   - Role: `readWrite`

2. Update Heroku MONGODB_URI:
```bash
heroku config:set MONGODB_URI=mongodb://kriyaquest_app:new_password@iad2-c18-1.mongo.objectrocket.com:52367,iad2-c18-2.mongo.objectrocket.com:52367,iad2-c18-0.mongo.objectrocket.com:52367/kriya-quest?replicaSet=de05c5f2fa984a01af6b482a046275a7 --app kriya-quest-backend
```

---

## 📋 Current Status

✅ Cloudinary configured (v19)  
✅ Create admin endpoint added (v20)  
⚠️ **Admin user creation blocked by MongoDB write permission**  
📝 **Action required:** Manual insert via ObjectRocket dashboard OR fix database permissions

---

## 🔐 Admin Credentials (After Creation)

```
Email: admin@kriyaquest.com
Password: AdminKriya2024!
```

Use these to login at: https://kriya-quest-dashboard.vercel.app/login

---

## 📞 Need Help?

If you don't have access to ObjectRocket dashboard:
- Contact Heroku support
- Email ObjectRocket: support@objectrocket.com
- Or provide ObjectRocket console access to developer

