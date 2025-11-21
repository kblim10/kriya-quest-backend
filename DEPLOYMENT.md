# Deployment ke Heroku - Step by Step

## Prerequisites yang Harus Diinstall:

### 1. Install Git
- Download: https://git-scm.com/download/win
- Install dengan default settings
- Restart terminal setelah install

### 2. Install Heroku CLI
- Download: https://devcenter.heroku.com/articles/heroku-cli
- Pilih: "64-bit Windows Installer"
- Install dengan default settings
- Restart terminal setelah install

---

## Langkah Deployment (Setelah Git & Heroku CLI Terinstall):

### 1. Inisialisasi Git Repository

```bash
cd "d:\backend kriya quest"
git init
git add .
git commit -m "Initial commit - Kriya Quest Backend"
```

### 2. Login ke Heroku

```bash
heroku login
```

Browser akan terbuka, klik "Log in" untuk authenticate.

### 3. Connect ke Heroku App yang Sudah Ada

```bash
heroku git:remote -a kriya-quest-backend
```

### 4. Set Environment Variables di Heroku

```bash
# Production settings
heroku config:set NODE_ENV=production

# JWT Secret (ganti dengan random string yang kuat)
heroku config:set JWT_SECRET=kriyaquest_prod_secret_2025_change_this

# Frontend URL (ganti dengan URL frontend Anda)
heroku config:set FRONTEND_URL=https://your-frontend-url.vercel.app

# Backend URL (akan otomatis jadi https://kriya-quest-backend.herokuapp.com)
heroku config:set BACKEND_URL=https://kriya-quest-backend.herokuapp.com

# Game URL (jika game web-based)
heroku config:set GAME_URL=https://your-game-url.com

# WhatsApp API (isi jika sudah punya)
heroku config:set WHATSAPP_API_URL=https://api.fonnte.com/send
heroku config:set WHATSAPP_API_KEY=your_api_key_here
heroku config:set WHATSAPP_SENDER_NUMBER=+6281234567890
```

### 5. Cek Config Vars (Pastikan MONGODB_URI sudah ada dari ObjectRocket)

```bash
heroku config --app kriya-quest-backend
```

Output harusnya menunjukkan:
- `MONGODB_URI` atau `OBJECTROCKET_URL` (sudah auto-inject dari add-on)
- Semua environment variables yang baru di-set

### 6. Deploy ke Heroku

```bash
git push heroku main
```

Jika branch utama Anda `master`:
```bash
git push heroku master
```

### 7. Check Logs untuk Memastikan Deploy Sukses

```bash
heroku logs --tail
```

Cari pesan:
```
✅ MongoDB Connected: ...
🚀 Kriya-Quest API Server
📡 Running on port ...
```

### 8. Open App di Browser

```bash
heroku open
```

Atau manual buka: https://kriya-quest-backend.herokuapp.com

Harusnya muncul response JSON:
```json
{
  "success": true,
  "message": "Welcome to Kriya-Quest API",
  "version": "1.0.0"
}
```

---

## Troubleshooting:

### Error: MongoDB Connection Failed
```bash
# Cek apakah MONGODB_URI ada
heroku config:get MONGODB_URI

# Atau cek ObjectRocket URL
heroku config:get OBJECTROCKET_URL
```

Jika tidak ada, berarti add-on belum terprovision dengan benar. Cek di Heroku Dashboard → Resources.

### Error: Application Error
```bash
# Lihat logs untuk detail error
heroku logs --tail

# Restart app
heroku restart
```

### Update Environment Variable
```bash
heroku config:set VARIABLE_NAME=new_value
```

### Rollback Deployment
```bash
heroku rollback
```

---

## Updating Code Setelah Deploy Pertama:

```bash
# 1. Edit code
# 2. Commit changes
git add .
git commit -m "Update: describe your changes"

# 3. Push ke Heroku
git push heroku main

# 4. Check logs
heroku logs --tail
```

---

## Important Notes:

1. **MongoDB URI:** ObjectRocket add-on akan otomatis inject `OBJECTROCKET_URL` atau `MONGODB_URI`. Pastikan `config/database.js` membaca variable yang benar.

2. **Port:** Heroku akan set PORT environment variable otomatis. Server sudah di-setup untuk gunakan `process.env.PORT`.

3. **HTTPS:** Heroku app otomatis punya HTTPS. Ganti semua `http://` jadi `https://` di environment variables production.

4. **Uploads Folder:** File upload akan hilang setiap restart di Heroku. Untuk production, pakai cloud storage (AWS S3, Cloudinary, dll).

---

## Test API Setelah Deploy:

### Health Check:
```bash
curl https://kriya-quest-backend.herokuapp.com/api/health
```

### Register Test:
```bash
curl -X POST https://kriya-quest-backend.herokuapp.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "phoneNumber": "081234567890",
    "role": "customer"
  }'
```

### Login Test:
```bash
curl -X POST https://kriya-quest-backend.herokuapp.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

---

**Setelah deploy sukses, API sudah bisa diakses dari frontend React dan game Godot!** 🚀
