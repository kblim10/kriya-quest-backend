# Migration dari Heroku MongoDB Add-on ke MongoDB Atlas

## 📝 Summary Perubahan

Proyek Kriya Quest Backend telah **diupdate** untuk menghapus ketergantungan pada Heroku MongoDB add-ons (ObjectRocket) dan beralih ke **MongoDB Atlas** (free tier).

---

## ✅ Apa yang Berubah?

### 1. **Konfigurasi Database** (`config/database.js`)
- ❌ **Sebelumnya:** Support multiple MongoDB variables (`ORMONGO_RS_URL`, `ORMONGO_URL`, `MONGODB_URI`)
- ✅ **Sekarang:** Hanya menggunakan `MONGODB_URI` (standar)

### 2. **Dokumentasi**
- ❌ **Dihapus:** `OBJECTROCKET-SETUP.md`
- ✅ **Ditambahkan:** `MONGODB-ATLAS-SETUP.md` - Panduan lengkap setup MongoDB Atlas
- ✅ **Diupdate:** 
  - `README.md` - Instruksi setup MongoDB Atlas
  - `DEPLOYMENT.md` - Guide deployment dengan MongoDB Atlas
  - `PRODUCTION-TESTING.md` - Testing dengan MongoDB Atlas
  - `FULL-DOCUMENTATION.md` - Tech stack update
  - `.github/copilot-instructions.md` - Instructions update

### 3. **Environment Variables**
- ❌ **Tidak lagi digunakan:** `ORMONGO_RS_URL`, `ORMONGO_URL`, `OBJECTROCKET_URL`
- ✅ **Satu-satunya variable:** `MONGODB_URI`

---

## 🚀 Action Required

### Jika Anda Sudah Punya Project yang Running:

#### 1. Setup MongoDB Atlas

Ikuti panduan lengkap di **[MONGODB-ATLAS-SETUP.md](./MONGODB-ATLAS-SETUP.md)**

**Quick checklist:**
- [ ] Buat account MongoDB Atlas
- [ ] Create M0 free cluster
- [ ] Create database user
- [ ] Whitelist IP `0.0.0.0/0`
- [ ] Get connection string

#### 2. Update Environment Variables

**Local Development (`.env`):**
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/kriyaquest?retryWrites=true&w=majority
```

**Production Heroku:**
```bash
heroku config:set MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/kriyaquest?retryWrites=true&w=majority" --app kriya-quest-backend
```

#### 3. (Optional) Migrate Data dari Old Database

Jika Anda punya data di ObjectRocket/old database:

**Export dari old database:**
```bash
mongodump --uri="mongodb://old-connection-string" --out="./backup"
```

**Import ke MongoDB Atlas:**
```bash
mongorestore --uri="mongodb+srv://username:password@cluster.mongodb.net/kriyaquest" "./backup/kriyaquest"
```

#### 4. Verify Deployment

**Local:**
```bash
npm run dev
```
Cek console: `✅ MongoDB Connected: ...`

**Production:**
```bash
heroku logs --tail --app kriya-quest-backend
```
Cek log: `✅ MongoDB Connected: ...`

---

## 💡 Kenapa Pindah ke MongoDB Atlas?

### Keuntungan MongoDB Atlas:

1. **✅ Gratis untuk Development**
   - M0 Free Tier: 512 MB storage
   - Cukup untuk testing dan small apps

2. **✅ Tidak Terikat dengan Heroku**
   - Bisa digunakan dengan hosting manapun (Heroku, Railway, Vercel, dll)
   - Portability lebih baik

3. **✅ Lebih Mudah Setup**
   - GUI yang user-friendly
   - Auto-scaling dan auto-backup (paid tiers)

4. **✅ Better Monitoring**
   - Real-time metrics
   - Query performance insights
   - Connection logs

5. **✅ Official MongoDB Service**
   - Support langsung dari MongoDB team
   - Always up-to-date dengan MongoDB features

### Masalah dengan Heroku Add-ons:

- ❌ **Paid only:** ObjectRocket tidak ada free tier
- ❌ **Vendor lock-in:** Sulit migrate ke hosting lain
- ❌ **Limited control:** Tidak full access ke database
- ❌ **Additional costs:** Biaya tambahan di atas Heroku dyno

---

## 🔒 Security Notes

### Connection String Protection:

⚠️ **JANGAN commit connection string ke Git!**

- ✅ Simpan di `.env` (local)
- ✅ Set di Heroku config vars (production)
- ✅ File `.env` sudah ada di `.gitignore`

### Password Best Practices:

1. **Strong password:** Minimal 12 karakter, kombinasi huruf/angka/symbol
2. **Encode special chars:** Jika password punya `@`, `:`, `/` → URL encode
3. **Rotate regularly:** Ganti password 3-6 bulan sekali

### IP Whitelisting:

**Development:**
- `0.0.0.0/0` (Allow all) - OK untuk testing

**Production:**
- Idealnya whitelist specific IPs
- Heroku: `0.0.0.0/0` (karena dyno IPs berubah-ubah)

---

## 📞 Troubleshooting

### Error: MongoNetworkError
**Problem:** Cannot connect to MongoDB  
**Solution:** Check IP whitelist di Atlas → Network Access → Add `0.0.0.0/0`

### Error: Authentication failed
**Problem:** Username/password salah  
**Solution:** 
- Verify credentials di Atlas → Database Access
- Encode special characters di password
- Reset password jika perlu

### Error: Command find requires authentication
**Problem:** User tidak punya permission  
**Solution:** 
- Check user privileges di Atlas → Database Access
- Set role: **Atlas admin** atau **Read and write to any database**

---

## 📚 Resources

### Dokumentasi:
- **Setup Guide:** [MONGODB-ATLAS-SETUP.md](./MONGODB-ATLAS-SETUP.md)
- **Deployment:** [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Testing:** [PRODUCTION-TESTING.md](./PRODUCTION-TESTING.md)

### External Links:
- MongoDB Atlas: https://www.mongodb.com/cloud/atlas
- Atlas Documentation: https://www.mongodb.com/docs/atlas/
- Atlas Free Tier: https://www.mongodb.com/pricing

---

## ✅ Migration Checklist

Untuk memastikan migration sukses:

- [ ] Read [MONGODB-ATLAS-SETUP.md](./MONGODB-ATLAS-SETUP.md)
- [ ] Create MongoDB Atlas account
- [ ] Deploy M0 free cluster
- [ ] Create database user
- [ ] Whitelist IP `0.0.0.0/0`
- [ ] Get connection string
- [ ] Update `.env` locally
- [ ] Test local: `npm run dev`
- [ ] Set Heroku config: `heroku config:set MONGODB_URI=...`
- [ ] Deploy to Heroku: `git push heroku main`
- [ ] Check logs: `heroku logs --tail`
- [ ] Verify API: Test endpoints dengan Postman
- [ ] (Optional) Migrate existing data
- [ ] Delete old MongoDB add-on dari Heroku (jika ada)

---

**Migration complete! 🎉**

Jika ada masalah, buka issue atau hubungi tim development.
