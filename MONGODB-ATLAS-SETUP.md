# MongoDB Atlas Setup Guide

## 📘 Kenapa MongoDB Atlas?

MongoDB Atlas adalah platform database-as-a-service (DBaaS) dari MongoDB yang:
- ✅ **Gratis** untuk tier M0 (512 MB storage)
- ✅ **Mudah setup** - tidak perlu install MongoDB di server
- ✅ **Auto-scaling** dan backup otomatis
- ✅ **Global deployment** - bisa pilih region terdekat
- ✅ **Terintegrasi** dengan Heroku, Vercel, dan platform lain

---

## 🚀 Setup MongoDB Atlas (Step by Step)

### 1. Buat Account MongoDB Atlas

1. Buka https://www.mongodb.com/cloud/atlas/register
2. Sign up dengan:
   - Email
   - Google Account, atau
   - GitHub Account (recommended)
3. Verify email jika diperlukan

---

### 2. Create Organization & Project

Setelah login pertama kali:

1. **Create Organization:**
   - Name: `Kriya Quest` (atau nama Anda)
   - Cloud Service: MongoDB Atlas
   - Click **Next** → **Create Organization**

2. **Create Project:**
   - Project Name: `kriya-quest-backend`
   - Click **Next** → **Create Project**

---

### 3. Deploy Database Cluster

1. Click **Build a Database**

2. **Pilih Deployment Option:**
   - Choose: **M0 - FREE** (Shared cluster)
   
3. **Cloud Provider & Region:**
   - Provider: **AWS** (recommended)
   - Region: Pilih yang terdekat:
     - Singapore: `ap-southeast-1` (Asia - Southeast)
     - Jakarta: `ap-southeast-3` (Asia - Jakarta)
   - Cluster Name: `kriya-quest-cluster`

4. Click **Create**

   ⏳ Proses deployment 1-3 menit.

---

### 4. Setup Database Access (Create User)

1. Setelah cluster dibuat, muncul prompt **Security Quickstart**

2. **Create Database User:**
   - Authentication Method: **Password**
   - Username: `kriyaadmin` (atau username pilihan Anda)
   - Password: Click **Autogenerate Secure Password** atau buat sendiri
     - Example: `KriyaQuest2024!`
   - ⚠️ **SIMPAN password ini** - akan digunakan di connection string
   - Database User Privileges: **Read and write to any database**
   - Click **Create User**

---

### 5. Setup Network Access (Whitelist IP)

Masih di Security Quickstart:

1. **Add IP Address:**
   - **For Development (Local):**
     - IP: `0.0.0.0/0` (Allow access from anywhere)
     - Description: `Allow all IPs`
   
   - **For Production (Heroku):**
     - IP: `0.0.0.0/0` (Allow access from anywhere)
     - Description: `Heroku deployment`
     - ⚠️ Heroku dyno IPs berubah-ubah, jadi harus whitelist semua IP

2. Click **Add Entry** → **Finish and Close**

---

### 6. Get Connection String

1. Click **Connect** (pada cluster Anda)

2. Pilih **Drivers**:
   - Driver: **Node.js**
   - Version: **5.5 or later**

3. Copy connection string:
   ```
   mongodb+srv://kriyaadmin:<password>@kriya-quest-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

4. **Modify Connection String:**
   
   Replace `<password>` dengan password user yang dibuat di Step 4:
   ```
   mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   
   Tambahkan nama database setelah `.net/`:
   ```
   mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest?retryWrites=true&w=majority
   ```

5. **Save connection string** ini untuk digunakan di:
   - Local: File `.env`
   - Production: Heroku config vars

---

## 💻 Setup untuk Development (Local)

### 1. Buat file `.env` (jika belum ada)

```bash
cd "d:\backend kriya quest"
copy .env.example .env
```

### 2. Edit `.env` dan isi `MONGODB_URI`

```env
# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest?retryWrites=true&w=majority

# JWT
JWT_SECRET=kriya_quest_secret_key_change_this

# URLs
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173
```

### 3. Test Connection

```bash
npm run dev
```

Jika berhasil, akan muncul:
```
✅ MongoDB Connected: kriya-quest-cluster-shard-00-00.xxxxx.mongodb.net
```

---

## ☁️ Setup untuk Production (Heroku)

### 1. Set MONGODB_URI di Heroku

Via Heroku CLI:
```bash
heroku config:set MONGODB_URI="mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest?retryWrites=true&w=majority" --app kriya-quest-backend
```

**⚠️ PENTING:** Gunakan tanda kutip `"..."` karena connection string mengandung special characters.

### 2. Verify Config

```bash
heroku config:get MONGODB_URI --app kriya-quest-backend
```

### 3. Check Logs

```bash
heroku logs --tail --app kriya-quest-backend
```

Should see:
```
✅ MongoDB Connected: kriya-quest-cluster-shard-00-00.xxxxx.mongodb.net
```

---

## 🔒 Special Characters di Password

Jika password mengandung special characters (`@`, `:`, `/`, `?`, `#`, dll), harus di-encode:

### Cara Encode Password:

**Manual:**
- `@` → `%40`
- `:` → `%3A`
- `/` → `%2F`
- `?` → `%3F`
- `#` → `%23`

**Example:**
- Password: `Kriya@Quest#2024`
- Encoded: `Kriya%40Quest%23024`
- Connection string:
  ```
  mongodb+srv://kriyaadmin:Kriya%40Quest%232024@cluster.mongodb.net/kriyaquest
  ```

**Via Online Tool:**
- https://www.urlencoder.org/
- Paste password → Click Encode

---

## 📊 Monitoring Database

### Via MongoDB Atlas Dashboard:

1. Login ke https://cloud.mongodb.com/
2. Select Project: `kriya-quest-backend`
3. Select Cluster: `kriya-quest-cluster`

**Metrics yang bisa dilihat:**
- ✅ **Connections** - jumlah koneksi aktif
- ✅ **Operations** - read/write per second
- ✅ **Storage** - disk usage (max 512 MB di free tier)
- ✅ **Network** - data transfer

### Via Mongo Shell (Optional):

Install MongoDB Shell:
```bash
# Download: https://www.mongodb.com/try/download/shell
mongosh "mongodb+srv://kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest" --username kriyaadmin
```

Basic commands:
```javascript
// Show databases
show dbs

// Use kriyaquest database
use kriyaquest

// Show collections
show collections

// Count users
db.users.countDocuments()

// List all users
db.users.find()

// Find admin users
db.users.find({ role: 'admin' })
```

---

## 🗄️ Backup & Restore

### Automatic Backups (Atlas)

Free tier M0 **TIDAK include automatic backup**.

Untuk enable backup, upgrade ke:
- **M2** - $9/month
- **M5** - $25/month

### Manual Backup via mongodump

Install MongoDB Database Tools:
- Download: https://www.mongodb.com/try/download/database-tools

```bash
# Backup database
mongodump --uri="mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest" --out="./backup"

# Restore database
mongorestore --uri="mongodb+srv://kriyaadmin:KriyaQuest2024!@kriya-quest-cluster.xxxxx.mongodb.net/kriyaquest" "./backup/kriyaquest"
```

---

## 🛠️ Troubleshooting

### Error: MongoNetworkError

```
MongoNetworkError: connection timed out
```

**Penyebab:**
- IP belum di-whitelist

**Solusi:**
1. Atlas Dashboard → Network Access
2. Add IP: `0.0.0.0/0` (allow all)

---

### Error: MongoServerError: bad auth

```
MongoServerError: Authentication failed
```

**Penyebab:**
- Username/password salah
- Password mengandung special characters tidak di-encode

**Solusi:**
1. Check username & password
2. Encode special characters di password
3. Atau reset password di Atlas:
   - Database Access → Edit User → Reset Password

---

### Error: Database not found

```
MongoError: database does not exist
```

**Solusi:**
- Pastikan nama database ada di connection string:
  ```
  .../kriyaquest?retryWrites=...
       ↑↑↑↑↑↑↑↑
  ```

---

### Storage Limit Reached (512 MB)

```
Atlas Cluster storage exceeded
```

**Solusi:**
1. **Delete old data:**
   ```javascript
   // Connect via mongosh
   use kriyaquest
   
   // Delete old orders (contoh: > 6 bulan)
   db.orders.deleteMany({ 
     createdAt: { $lt: new Date('2024-05-01') } 
   })
   
   // Delete test data
   db.users.deleteMany({ email: /test@/ })
   ```

2. **Upgrade plan:**
   - M2 (2 GB) - $9/month
   - M5 (5 GB) - $25/month

---

### Slow Queries

**Check Indexes:**
```javascript
// Via mongosh
use kriyaquest

// Show indexes for collection
db.users.getIndexes()
db.products.getIndexes()
db.orders.getIndexes()
```

**Create Missing Indexes:**
```javascript
// Email index (untuk login)
db.users.createIndex({ email: 1 }, { unique: true })

// Product status index
db.products.createIndex({ status: 1 })

// Order buyer & status index
db.orders.createIndex({ buyer: 1, status: 1 })
```

---

## 🔐 Security Best Practices

### 1. Secure Password
- Minimal 12 karakter
- Kombinasi huruf besar, kecil, angka, symbol
- Jangan gunakan password yang mudah ditebak

### 2. Limited IP Whitelist (Production)
- Hindari `0.0.0.0/0` jika memungkinkan
- Whitelist hanya IP yang diperlukan

### 3. Rotate Credentials
- Ganti password database secara berkala (3-6 bulan)
- Update `MONGODB_URI` di Heroku setelah ganti password

### 4. Monitor Access
- Check Connection Logs di Atlas Dashboard
- Alert jika ada koneksi mencurigakan

---

## 📈 Upgrade to Paid Tier (Optional)

Jika aplikasi sudah production dan perlu fitur lebih:

| Feature | M0 (Free) | M2 ($9/mo) | M5 ($25/mo) |
|---------|-----------|------------|-------------|
| Storage | 512 MB | 2 GB | 5 GB |
| RAM | Shared | 256 MB | 512 MB |
| Backup | ❌ | ✅ | ✅ |
| Advanced Monitoring | ❌ | ✅ | ✅ |

**Cara Upgrade:**
1. Atlas Dashboard → Cluster
2. Click **Upgrade**
3. Select tier (M2/M5)
4. Confirm payment method

---

## ✅ Checklist Setup MongoDB Atlas

- [ ] Buat account MongoDB Atlas
- [ ] Create organization & project
- [ ] Deploy M0 free cluster
- [ ] Create database user dengan strong password
- [ ] Whitelist IP (0.0.0.0/0 untuk development)
- [ ] Get connection string
- [ ] Set `MONGODB_URI` di `.env` (local)
- [ ] Test connection: `npm run dev`
- [ ] Set `MONGODB_URI` di Heroku (production)
- [ ] Verify production deployment: `heroku logs --tail`
- [ ] Create admin account: `npm run create-admin` (local)

---

**MongoDB Atlas siap digunakan! 🚀**

Jika ada pertanyaan, lihat dokumentasi resmi:
- https://www.mongodb.com/docs/atlas/
- https://www.mongodb.com/docs/atlas/troubleshoot-connection/
