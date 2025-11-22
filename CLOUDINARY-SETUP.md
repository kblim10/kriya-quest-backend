# Cloudinary Setup Guide

## 📸 Apa itu Cloudinary?

Cloudinary adalah cloud storage untuk menyimpan gambar dan file. Kita pakai ini karena:
- Heroku file system **ephemeral** (file upload hilang saat dyno restart)
- Automatic image optimization
- CDN untuk loading cepat
- Support berbagai format (jpg, png, webp, 3D models)

---

## 🚀 Step 1: Daftar Cloudinary

1. Buka: https://cloudinary.com
2. Klik **"Sign Up for Free"**
3. Isi form registrasi atau gunakan Google account
4. Verifikasi email

**Free Plan Limits:**
- 25 GB storage
- 25 GB bandwidth/month
- Cukup untuk development & production awal

---

## 🔑 Step 2: Get Credentials

1. Login ke Cloudinary Dashboard
2. Di halaman pertama (Dashboard), lihat box **"Account Details"**
3. Copy 3 credentials ini:

```
Cloud Name: your_cloud_name_here
API Key: 123456789012345
API Secret: abcdefghijklmnopqrstuvwxyz1234
```

**Contoh screenshot lokasi:**
```
┌─────────────────────────────────┐
│   Account Details               │
├─────────────────────────────────┤
│ Cloud name: mycompany           │
│ API Key:    987654321098765     │
│ API Secret: ******************  │ ← Klik "Show" untuk lihat
│             [Copy] [Show]       │
└─────────────────────────────────┘
```

---

## ⚙️ Step 3: Set di Heroku

### Via Heroku CLI (Recommended):

```bash
heroku config:set CLOUDINARY_CLOUD_NAME=your_cloud_name --app kriya-quest-backend
heroku config:set CLOUDINARY_API_KEY=your_api_key --app kriya-quest-backend
heroku config:set CLOUDINARY_API_SECRET=your_api_secret --app kriya-quest-backend
```

### Via Heroku Dashboard (Alternative):

1. Buka: https://dashboard.heroku.com
2. Pilih app: **kriya-quest-backend**
3. Tab: **Settings**
4. Scroll ke **Config Vars**
5. Klik **"Reveal Config Vars"**
6. Tambahkan 3 variables:

| KEY | VALUE |
|-----|-------|
| CLOUDINARY_CLOUD_NAME | your_cloud_name |
| CLOUDINARY_API_KEY | your_api_key |
| CLOUDINARY_API_SECRET | your_api_secret |

7. Klik **"Add"** untuk setiap variable

---

## ✅ Step 4: Verify Configuration

Check apakah sudah ter-set:

```bash
heroku config --app kriya-quest-backend | grep CLOUDINARY
```

Expected output:
```
CLOUDINARY_API_KEY:    123456789012345
CLOUDINARY_API_SECRET: abcdefghijklmnopqrstuvwxyz1234
CLOUDINARY_CLOUD_NAME: mycompany
```

---

## 🧪 Step 5: Test Upload

### Test via Postman:

1. **Login sebagai craftsman** (get token)

```http
POST https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/auth/login
Content-Type: application/json

{
  "email": "craftsman@example.com",
  "password": "password123"
}
```

2. **Upload product dengan gambar**

```http
POST https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/products
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: multipart/form-data

name: Test Product
category: Kerajinan Tangan
price: 100000
stock: 10
description: Test upload
image: [SELECT FILE - JPG/PNG, max 5MB]
```

3. **Check response:**

```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "Test Product",
    "images": [
      "https://res.cloudinary.com/your_cloud_name/image/upload/v1234567890/kriya-quest/products/abc123.jpg"
    ],
    "imagePublicId": "kriya-quest/products/abc123"
  }
}
```

4. **Verify di Cloudinary Dashboard:**
   - Media Library → Folder `kriya-quest/products`
   - Gambar harus muncul disana

---

## 📁 Folder Structure di Cloudinary

Backend kita otomatis buat folder structure:

```
cloudinary/
└── kriya-quest/
    ├── products/          ← Product images (800x800px, auto optimized)
    └── models/            ← 3D models (.glb, .gltf, .obj, .fbx)
```

---

## 🔒 Security Notes

**PENTING:**
- ❌ Jangan commit API Secret ke Git
- ✅ API Secret hanya di Heroku config vars
- ✅ Frontend TIDAK butuh Cloudinary credentials (upload via backend)
- ✅ Cloudinary API Key boleh di frontend (hanya untuk display image)

---

## 🐛 Troubleshooting

### Error: "Must supply cloud_name"
**Solusi:** 
- Cek `CLOUDINARY_CLOUD_NAME` sudah di-set di Heroku
- Restart Heroku dyno: `heroku restart -a kriya-quest-backend`

### Error: "Invalid API Key"
**Solusi:**
- Double check API Key dari Cloudinary dashboard
- Pastikan tidak ada spasi atau karakter extra

### Error: "File too large"
**Solusi:**
- Max 5MB untuk images
- Max 50MB untuk 3D models
- Compress image sebelum upload

### Image tidak muncul setelah upload
**Solusi:**
- Check Cloudinary dashboard → Media Library
- Verify folder `kriya-quest/products` exists
- Check `imagePublicId` di database

---

## 💡 Tips & Best Practices

### 1. Image Optimization
Cloudinary otomatis optimize:
- Format conversion (JPEG → WebP jika browser support)
- Quality adjustment (balance size vs quality)
- Resize to max 800x800px

### 2. Naming Convention
Public ID format: `kriya-quest/products/{random_filename}`
- Folder prefix: `kriya-quest` (isolate dari project lain)
- Sub-folder: `products` atau `models`

### 3. Delete Old Images
Backend otomatis delete old image saat update product:
```javascript
// Di productController.js updateProduct()
if (product.imagePublicId) {
  await deleteFile(product.imagePublicId);
}
```

### 4. Monitoring Usage
Check usage di Cloudinary Dashboard:
- Storage used
- Bandwidth used
- Transformations count

Free plan limit:
- Storage: 25 GB
- Bandwidth: 25 GB/month

---

## 📚 Resources

- **Cloudinary Dashboard:** https://cloudinary.com/console
- **Node.js SDK Docs:** https://cloudinary.com/documentation/node_integration
- **Upload Widget:** https://cloudinary.com/documentation/upload_widget
- **Pricing:** https://cloudinary.com/pricing

---

## ✅ Checklist

Setup complete jika semua ini ✅:

- [ ] Akun Cloudinary sudah dibuat
- [ ] Dapat Cloud Name, API Key, API Secret
- [ ] 3 credentials sudah di-set di Heroku config vars
- [ ] Backend sudah di-deploy ulang (otomatis reload env vars)
- [ ] Test upload product dengan gambar berhasil
- [ ] Gambar muncul di Cloudinary Media Library
- [ ] Gambar URL accessible dari browser

---

**Status:** Cloudinary siap digunakan! 🎉

**Next Step:** Test upload di production atau lanjut implement admin user creation.
