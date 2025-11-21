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
