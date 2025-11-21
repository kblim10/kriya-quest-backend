# Kriya-Quest Backend API

Backend REST API untuk platform **Kriya-Quest Game-Commerce** yang menghubungkan Game Mobile (Godot) dengan Web Dashboard (React).

---

## 🎯 Fitur Utama

### ✅ Authentication & Authorization
- Register & Login dengan JWT
- Role-based access (Craftsman vs Customer)
- Protected routes dengan middleware

### ✅ Product Management
- CRUD produk (Craftsman)
- Upload gambar produk
- Product status workflow: `pending_approval` → `in_3d_modeling` → `active` → `inactive`
- Public API untuk game (list produk aktif)

### ✅ Order Management (Game-Commerce Flow)
- **Create Order** dari game (status: `waiting_confirmation`)
- **Confirm Order** dari web customer (pilih kurir/pickup + alamat)
- **Update Status** dari web craftsman (processing → shipped/ready → completed)
- Order timeline tracking
- Cancel order (jika masih pending)

### ✅ Store Management
- Profil toko perajin (gameLocation + realLocation + GPS)
- API untuk game map (list semua toko)

### ✅ WhatsApp Notifications
- Notifikasi ke perajin saat ada order baru
- Notifikasi ke customer saat order dikonfirmasi
- Notifikasi update pengiriman (shipped/ready)

---

## 🏗️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB (Mongoose ODM)
- **Authentication:** JWT (JSON Web Tokens)
- **File Upload:** Multer
- **HTTP Client:** Axios (untuk WhatsApp API)
- **Environment:** dotenv

---

## 📁 Struktur Proyek

```
backend-kriya-quest/
├── config/
│   └── database.js          # MongoDB connection
├── controllers/
│   ├── authController.js    # Auth logic (register, login, profile)
│   ├── productController.js # Product CRUD
│   ├── orderController.js   # Order management (create, confirm, update)
│   └── storeController.js   # Store list untuk game
├── middleware/
│   ├── auth.js              # JWT protect & authorize
│   ├── upload.js            # Multer file upload
│   └── errorHandler.js      # Global error handler
├── models/
│   ├── User.js              # User schema (Craftsman + Customer)
│   ├── Product.js           # Product schema
│   └── Order.js             # Order schema
├── routes/
│   ├── authRoutes.js        # Auth endpoints
│   ├── productRoutes.js     # Product endpoints
│   ├── orderRoutes.js       # Order endpoints
│   └── storeRoutes.js       # Store endpoints
├── utils/
│   ├── jwtUtils.js          # JWT helpers
│   └── whatsappService.js   # WhatsApp API integration
├── uploads/                 # Folder untuk gambar produk
├── .env.example             # Environment variables template
├── .gitignore
├── package.json
├── server.js                # Main server file
└── README.md
```

---

## 🚀 Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment Variables

Copy `.env.example` ke `.env` dan isi semua variabel:

```bash
cp .env.example .env
```

Isi `.env` dengan konfigurasi Anda:

```env
# MongoDB URI dari MongoDB Atlas
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/kriyaquest

# JWT Secret (generate random string)
JWT_SECRET=your_super_secret_key_change_this

# WhatsApp API (pilih salah satu provider)
WHATSAPP_API_URL=https://api.fonnte.com/send
WHATSAPP_API_KEY=your_fonnte_api_key
```

### 3. Setup MongoDB Atlas

1. Buat account di [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create new cluster (free tier)
3. Create database user
4. Whitelist IP address (0.0.0.0/0 untuk development)
5. Get connection string dan paste ke `MONGODB_URI`

### 4. Setup WhatsApp Business API

**Pilihan Provider:**

#### A. Fonnte (Recommended - Lokal Indonesia)
- Website: https://fonnte.com
- Harga: ~Rp 100.000/bulan
- Cara setup:
  1. Register & login
  2. Add device (scan QR dengan HP)
  3. Get API key dari dashboard
  4. Paste ke `WHATSAPP_API_KEY`

#### B. Wablas
- Website: https://wablas.com
- Harga: Mulai Rp 75.000/bulan

#### C. Twilio (Global)
- Website: https://www.twilio.com/whatsapp
- Harga: Pay per message ($0.005/msg)

### 5. Run Development Server

```bash
npm run dev
```

Server akan jalan di `http://localhost:5000`

### 6. Run Production

```bash
npm start
```

---

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register user baru (craftsman/customer) |
| POST | `/api/auth/login` | Public | Login dan dapat JWT token |
| GET | `/api/auth/me` | Private | Get current user profile |
| PUT | `/api/auth/profile` | Private | Update profile |
| POST | `/api/auth/addresses` | Customer | Add saved address |
| PUT | `/api/auth/addresses/:id` | Customer | Update address |
| DELETE | `/api/auth/addresses/:id` | Customer | Delete address |

### Products

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/products` | Public | List produk (filter: status, category, artisan) |
| GET | `/api/products/:id` | Public | Detail produk |
| POST | `/api/products` | Craftsman | Create produk baru (+ upload image) |
| PUT | `/api/products/:id` | Craftsman | Update produk |
| DELETE | `/api/products/:id` | Craftsman | Delete produk |
| PUT | `/api/products/:id/status` | Craftsman/Admin | Update product status |

### Orders

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders` | Public/Game | Create order dari game (status: waiting_confirmation) |
| GET | `/api/orders/my-orders` | Customer | Get my orders |
| GET | `/api/orders/store-orders` | Craftsman | Get store orders |
| GET | `/api/orders/:id` | Private | Get order detail |
| PUT | `/api/orders/:id/confirm` | Customer | Confirm order (pilih kurir/pickup + alamat) |
| PUT | `/api/orders/:id/status` | Craftsman | Update order status + resi |
| PUT | `/api/orders/:id/cancel` | Both | Cancel order |

### Stores

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/stores` | Public | List semua toko (untuk game map) |
| GET | `/api/stores/:id` | Public | Detail toko |

---

## 🔄 Game-Commerce Flow (Order Lifecycle)

### 1. **Create Order (dari Game Godot)**

```http
POST /api/orders
Content-Type: application/json

{
  "buyerId": "USER_ID",
  "products": [
    {
      "productId": "PRODUCT_ID",
      "quantity": 2
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order berhasil dibuat. Silakan konfirmasi pengiriman di web.",
  "data": {
    "orderId": "ORD-00001",
    "status": "waiting_confirmation",
    "totalAmount": 1500000
  }
}
```

**Actions:**
- Order dibuat dengan status `waiting_confirmation`
- Stok produk dikurangi
- WhatsApp notif ke perajin: "Order baru masuk"
- Customer diarahkan ke web untuk konfirmasi pengiriman

---

### 2. **Confirm Order (dari Web Customer)**

```http
PUT /api/orders/:id/confirm
Authorization: Bearer JWT_TOKEN
Content-Type: application/json

{
  "shippingMethod": "courier",
  "shippingAddress": {
    "recipientName": "John Doe",
    "phone": "081234567890",
    "fullAddress": "Jl. Example No. 123",
    "district": "Tanjung Karang",
    "postalCode": "35111"
  },
  "customerNotes": "Kirim pagi hari"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order berhasil dikonfirmasi. Menunggu perajin memproses.",
  "data": {
    "orderId": "ORD-00001",
    "status": "pending"
  }
}
```

**Actions:**
- Status berubah ke `pending`
- WhatsApp notif ke customer: "Order dikonfirmasi, sedang dikemas"
- Perajin bisa lihat order di dashboard

---

### 3. **Update Status (dari Web Craftsman)**

```http
PUT /api/orders/:id/status
Authorization: Bearer JWT_TOKEN
Content-Type: application/json

{
  "status": "shipped",
  "resiNumber": "JNE123456789",
  "courierName": "JNE",
  "notes": "Paket sudah dikirim"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Status order berhasil diupdate",
  "data": {
    "orderId": "ORD-00001",
    "status": "shipped",
    "resiNumber": "JNE123456789"
  }
}
```

**Actions:**
- Status diupdate sesuai input
- Timeline ditambah entry baru
- WhatsApp notif ke customer (jika shipped/ready): "Paket dikirim + no. resi"

---

## 🔐 Authentication Headers

Untuk endpoint yang memerlukan authentication, gunakan header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

**Cara mendapatkan token:**
1. Login via `/api/auth/login`
2. Response akan berisi `token`
3. Simpan token di localStorage/cookie
4. Kirim di header setiap request

---

## 📝 Environment Variables Explained

```env
# Server
NODE_ENV=development         # development | production
PORT=5000                    # Port server (default 5000)
BACKEND_URL=http://localhost:5000  # Base URL backend

# CORS
FRONTEND_URL=http://localhost:5173  # URL React frontend
GAME_URL=http://localhost:3000      # URL Godot game (jika web-based)

# Database
MONGODB_URI=mongodb+srv://...        # MongoDB Atlas connection string

# JWT
JWT_SECRET=random_secret_key_here    # Secret untuk sign JWT token
JWT_EXPIRE=30d                       # Token expiration (30 days)

# WhatsApp
WHATSAPP_API_URL=https://...         # API endpoint provider
WHATSAPP_API_KEY=your_key_here       # API key/token
WHATSAPP_SENDER_NUMBER=+62812...     # Nomor pengirim (format internasional)
```

---

## 🧪 Testing dengan Postman/Thunder Client

### 1. **Register Craftsman**

```http
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Toko Budaya Lampung",
  "email": "toko@example.com",
  "password": "password123",
  "phoneNumber": "081234567890",
  "role": "craftsman",
  "storeName": "Toko Budaya Lampung",
  "storeCategory": "Kerajinan Tangan",
  "gameLocation": "Jl. Raden Intan No. 45, Tanjung Karang",
  "realLocation": "Jl. Raden Intan No. 123, Tanjung Karang Pusat",
  "district": "Tanjung Karang Pusat",
  "gpsCoordinates": {
    "latitude": "-5.4292",
    "longitude": "105.2619"
  }
}
```

### 2. **Register Customer**

```http
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "customer@example.com",
  "password": "password123",
  "phoneNumber": "081234567890",
  "role": "customer",
  "gameUsername": "john_player"
}
```

### 3. **Login**

```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "toko@example.com",
  "password": "password123"
}
```

Copy `token` dari response untuk request selanjutnya.

---

## 🐛 Troubleshooting

### MongoDB Connection Error
```
❌ MongoDB Connection Error: ...
```

**Solusi:**
- Cek `MONGODB_URI` di `.env` (pastikan format benar)
- Whitelist IP di MongoDB Atlas (Network Access → Add IP → 0.0.0.0/0)
- Pastikan username/password benar

### JWT Token Invalid
```
401: Token tidak valid atau expired
```

**Solusi:**
- Token sudah expired (default 30 hari)
- Login ulang untuk dapat token baru
- Pastikan header `Authorization: Bearer TOKEN` benar

### WhatsApp Notification Not Sent
```
⚠️ WhatsApp API not configured
```

**Solusi:**
- Isi `WHATSAPP_API_URL` dan `WHATSAPP_API_KEY` di `.env`
- Jika belum punya API key, notifikasi akan di-log ke console saja

### Upload Image Failed
```
File terlalu besar. Maksimal 5MB
```

**Solusi:**
- Compress gambar sebelum upload
- Ubah limit di `middleware/upload.js` jika perlu

---

## 📦 Deploy ke Production

### 1. **Deploy ke Heroku**

```bash
# Login Heroku
heroku login

# Create app
heroku create kriyaquest-api

# Set environment variables
heroku config:set MONGODB_URI=your_mongodb_uri
heroku config:set JWT_SECRET=your_secret
heroku config:set WHATSAPP_API_KEY=your_key

# Deploy
git push heroku main
```

### 2. **Deploy ke Railway**

1. Push code ke GitHub
2. Connect repository di [Railway.app](https://railway.app)
3. Add environment variables
4. Deploy otomatis

### 3. **Deploy ke VPS (DigitalOcean/AWS)**

```bash
# Install Node.js & PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# Clone repo
git clone your-repo-url
cd backend-kriya-quest
npm install

# Setup .env
nano .env  # isi semua variabel

# Start with PM2
pm2 start server.js --name kriyaquest-api
pm2 save
pm2 startup
```

---

## 🔒 Security Best Practices

- ✅ Jangan commit `.env` ke git (sudah di `.gitignore`)
- ✅ Gunakan `JWT_SECRET` yang kuat (minimal 32 karakter random)
- ✅ Enable HTTPS di production
- ✅ Whitelist IP MongoDB Atlas (jangan 0.0.0.0/0 di production)
- ✅ Rate limiting untuk API (install `express-rate-limit`)
- ✅ Helmet.js untuk security headers

---

## 📄 License

Proprietary - Kriya-Quest Team © 2025

---

## 🤝 Support

Jika ada pertanyaan atau issue, hubungi tim development atau buat issue di repository.

**Happy Coding! 🚀**
