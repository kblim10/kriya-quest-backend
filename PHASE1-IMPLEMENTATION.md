# Phase 1: Admin & Invite System - Implementation Guide

## ✅ Completed Features

### Backend Changes

#### 1. **New Models**
- ✅ `InviteToken` model (`models/InviteToken.js`)
  - Token generation and validation
  - Expiry management (default 7 days)
  - Status tracking (pending/used/expired/revoked)
  - Relationship with User (createdBy, usedBy, revokedBy)

#### 2. **Updated Models**
- ✅ `User` model - Added `admin` role
  ```javascript
  role: { 
    type: String, 
    enum: ['admin', 'craftsman', 'customer'] 
  }
  ```

#### 3. **New Middleware**
- ✅ `adminAuth.js`
  - `adminOnly` - Restrict routes to admin only
  - `restrictTo(...roles)` - Flexible role-based access control

#### 4. **New Controllers**
- ✅ `adminController.js`
  - Generate invite tokens
  - List/filter invites
  - Revoke invites
  - Resend invites
  - Get invite statistics
  - Get user statistics

#### 5. **Updated Controllers**
- ✅ `authController.js`
  - Separated customer registration (public)
  - Added craftsman registration (invite-based)
  - Added invite token validation endpoint
  - Updated registration to disable public craftsman signup

#### 6. **New Routes**
- ✅ `adminRoutes.js`
  ```
  POST   /api/admin/invites              - Generate invite
  GET    /api/admin/invites              - List invites (with filters)
  GET    /api/admin/invites/stats        - Invite statistics
  DELETE /api/admin/invites/:id          - Revoke invite
  POST   /api/admin/invites/:id/resend   - Resend invite
  GET    /api/admin/users                - List all users
  GET    /api/admin/users/stats          - User statistics
  ```

#### 7. **Updated Routes**
- ✅ `authRoutes.js`
  ```
  POST /api/auth/register                - Customer registration only
  POST /api/auth/register/craftsman      - Craftsman registration (with token)
  GET  /api/auth/validate-invite/:token  - Validate invite token
  POST /api/auth/login                   - Login (all roles)
  ```

#### 8. **Admin Creation Script**
- ✅ `scripts/createAdmin.js` - Interactive CLI to create admin accounts
  - Run with: `npm run create-admin`

---

### Frontend Changes

#### 1. **New Pages**
- ✅ `AdminDashboard.jsx` (`/admin/dashboard`)
  - Statistics overview (users, invites)
  - Quick action cards
  - Role-based navigation

- ✅ `InviteManagement.jsx` (`/admin/invites`)
  - Generate new invites
  - List all invites with filters (all/pending/used/expired/revoked)
  - Resend/revoke actions
  - Copy invite link to clipboard

- ✅ `CraftsmanRegister.jsx` (`/register/craftsman?token=xxx`)
  - Validate invite token
  - Full registration form for craftsmen
  - Store profile setup
  - Location management

#### 2. **Updated Components**
- ✅ `App.jsx`
  - Added admin routes
  - Added craftsman registration route
  - Updated role-based redirection logic
  - Fixed user storage (use full user object instead of separate fields)

- ✅ `Sidebar.jsx`
  - Added admin menu items
  - Updated role detection from `user.role`
  - Added admin icons and labels

---

## 🚀 How to Use

### 1. Create Admin Account (First Time Setup)

```bash
cd "d:\backend kriya quest"
node scripts/createAdmin.js
```

Follow the prompts to create your first admin account.

### 2. Login as Admin

1. Go to: `http://localhost:5173/login`
2. Login with admin credentials
3. You'll be redirected to `/admin/dashboard`

### 3. Generate Craftsman Invite

1. Navigate to **Admin Dashboard** → **Manage Invites**
2. Click **"+ Generate New Invite"**
3. Enter craftsman's email
4. Set expiry (default: 7 days)
5. Click **Generate**
6. Copy the invite link and send it to the craftsman

### 4. Craftsman Registration

1. Craftsman receives invite link: `http://localhost:5173/register/craftsman?token=xxx`
2. Opens link in browser
3. System validates token automatically
4. If valid, shows registration form with pre-filled email
5. Craftsman fills in:
   - Personal info (name, password, phone)
   - Store info (name, category, description)
   - Location (game location, real address, GPS)
6. Submit → Account created → Redirected to dashboard

---

## 🔒 Security Features

1. **Invite Token Security:**
   - 32-byte random hex token (256-bit)
   - Auto-expiry (default 7 days)
   - Single-use (marked as 'used' after registration)
   - Can be revoked by admin

2. **Role-Based Access:**
   - Admin-only endpoints protected with `adminOnly` middleware
   - Automatic role-based redirection
   - Frontend route guards

3. **Email Validation:**
   - Prevent duplicate invites for same email
   - Email must match invite during registration
   - Check existing users before generating invite

---

## 📊 Admin Panel Features

### Dashboard Statistics:
- Total users (admin/craftsman/customer)
- Invite token stats (total/pending/used/expired/revoked)
- Quick action buttons

### Invite Management:
- Generate invites with custom expiry
- Filter by status
- Resend expired invites (generates new token)
- Revoke pending invites
- View invite history

---

## 🔄 API Endpoints Reference

### Admin Endpoints (Requires Admin Auth)

**Generate Invite:**
```http
POST /api/admin/invites
Authorization: Bearer <admin_token>

{
  "email": "craftsman@example.com",
  "expiresInDays": 7
}
```

**List Invites:**
```http
GET /api/admin/invites?status=pending&page=1&limit=20
Authorization: Bearer <admin_token>
```

**Invite Statistics:**
```http
GET /api/admin/invites/stats
Authorization: Bearer <admin_token>
```

**Revoke Invite:**
```http
DELETE /api/admin/invites/:inviteId
Authorization: Bearer <admin_token>
```

**Resend Invite:**
```http
POST /api/admin/invites/:inviteId/resend
Authorization: Bearer <admin_token>
```

### Auth Endpoints (Public)

**Validate Invite Token:**
```http
GET /api/auth/validate-invite/:token
```

**Register Craftsman:**
```http
POST /api/auth/register/craftsman

{
  "token": "invite_token_here",
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "phoneNumber": "08123456789",
  "storeName": "Kerajinan John",
  "storeCategory": "Kerajinan Tangan",
  "storeDescription": "...",
  "gameLocation": "Jl. Raden Intan No. 123",
  "realLocation": "Jl. Soekarno Hatta No. 456, Bandar Lampung",
  "district": "Tanjung Karang Pusat",
  "gpsCoordinates": {
    "latitude": "-5.3971",
    "longitude": "105.2668"
  },
  "openHours": "Senin-Jumat: 09:00-17:00"
}
```

---

## 🧪 Testing Checklist

### Backend:
- [ ] Create admin account via script
- [ ] Login as admin
- [ ] Generate invite token
- [ ] Validate invite token endpoint
- [ ] Register craftsman with valid token
- [ ] Try registering with expired token (should fail)
- [ ] Try registering with used token (should fail)
- [ ] Revoke pending invite
- [ ] Try registering with revoked token (should fail)

### Frontend:
- [ ] Admin can access admin dashboard
- [ ] Admin can generate invites
- [ ] Admin can view invite list
- [ ] Admin can filter invites by status
- [ ] Admin can copy invite link
- [ ] Admin can revoke invites
- [ ] Admin can resend invites
- [ ] Craftsman can register via valid invite link
- [ ] Craftsman cannot access registration without token
- [ ] Non-admin cannot access admin routes

---

## 📝 Environment Variables

Make sure these are set in `.env`:

```env
# Required
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173

# Optional
PORT=5000
NODE_ENV=development
```

---

## 🐛 Known Issues & Solutions

### Issue: PowerShell execution policy blocks npm
**Solution:** Use node directly:
```powershell
node scripts/createAdmin.js
```

### Issue: Token validation fails
**Solution:** Check token in URL is complete and not truncated

### Issue: Admin routes show 403 Forbidden
**Solution:** Make sure user has 'admin' role in database

---

## 📦 Next Steps (Phase 2)

Once Phase 1 is tested and deployed:

1. **Socket.io Integration** - Real-time notifications
2. **Payment Gateway** - Midtrans/Xendit integration
3. **Order Flow** - Game → Backend → Payment
4. **WebSocket Events** - Order updates, notifications
5. **Cloudinary Setup** - Product images and 3D models

---

## 🚢 Deployment Checklist

Before deploying to production:

1. [ ] Create admin account on production database
2. [ ] Update `FRONTEND_URL` in Heroku config vars
3. [ ] Test invite email flow
4. [ ] Test craftsman registration end-to-end
5. [ ] Verify admin panel is accessible only to admins
6. [ ] Check all API endpoints with Postman
7. [ ] Test role-based redirects
8. [ ] Deploy backend to Heroku
9. [ ] Deploy frontend to Vercel
10. [ ] Update CORS settings if needed

---

## 📞 Support

If you encounter issues:
1. Check logs: `heroku logs --tail -a kriya-quest-backend`
2. Verify environment variables
3. Test endpoints with Postman
4. Check database for user roles

---

**Last Updated:** November 22, 2025
**Version:** 1.1.0 - Phase 1 Complete
