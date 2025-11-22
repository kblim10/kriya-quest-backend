# Phase 3 & 4 Implementation Summary

## ✅ Phase 3: Game Integration - COMPLETED

### 1. Coin Economy System
**Model: `models/CoinTransaction.js`**
- Tracks all coin transactions (earn, spend, refund, admin adjustment)
- Maintains balance snapshots for each transaction
- Static methods:
  - `getUserBalance(userId)` - Get current balance + recent 20 transactions
  - `recordTransaction(data)` - Atomic balance update with transaction record

**Schema Fields:**
- `user` - Reference to User model
- `transactionType` - earn | spend | refund | admin_adjustment
- `amount` - Transaction amount (positive for earn, negative for spend)
- `balance` - Balance after transaction
- `source` - quest | achievement | purchase | order_refund | admin
- `referenceId` - Link to related Order/Quest
- `description` - Human-readable description
- `metadata` - Additional data (questId, achievementId, productId, etc.)

### 2. User Model Extensions
**Updated: `models/User.js`**
- `coinBalance` (Number, default: 0) - Current coin balance
- `gameData` (Object):
  - `playerId` (String, unique) - Godot game player ID
  - `level` (Number, default: 1)
  - `experience` (Number, default: 0)
  - `lastLogin` (Date)
  - `achievements` (Array) - List of unlocked achievements
  - `completedQuests` (Array) - List of completed quest IDs

### 3. Game API Endpoints
**Controller: `controllers/gameController.js`**
**Routes: `routes/gameRoutes.js`**

#### POST /api/game/sync-customer
Sync customer data from Godot game
```json
Request:
{
  "playerId": "player_123",
  "username": "john_doe",
  "email": "john@example.com",
  "phoneNumber": "081234567890",
  "gameData": {
    "level": 5,
    "experience": 1250,
    "achievements": ["first_quest", "master_crafter"],
    "completedQuests": ["quest_1", "quest_2"]
  }
}

Response:
{
  "success": true,
  "message": "Customer synced successfully",
  "data": {
    "customerId": "user_id",
    "coinBalance": 500,
    "gameData": {...}
  }
}
```

#### POST /api/game/earn-coins
Award coins to player
```json
Request:
{
  "playerId": "player_123",
  "amount": 100,
  "source": "quest",
  "referenceId": "quest_5",
  "description": "Completed Quest: Master Craftsman Challenge",
  "metadata": {
    "questId": "quest_5",
    "questName": "Master Craftsman Challenge"
  }
}

Response:
{
  "success": true,
  "message": "Coins earned successfully",
  "data": {
    "transaction": {...},
    "newBalance": 600
  }
}
```

#### POST /api/game/spend-coins
Deduct coins for purchases
```json
Request:
{
  "playerId": "player_123",
  "amount": 200,
  "referenceId": "order_id_123",
  "description": "Purchased Traditional Batik Cloth",
  "metadata": {
    "orderId": "order_id_123",
    "productId": "product_id_456"
  }
}

Response:
{
  "success": true,
  "message": "Coins spent successfully",
  "data": {
    "transaction": {...},
    "newBalance": 400
  }
}
```

#### GET /api/game/balance/:playerId
Get player balance and transaction history
```json
Response:
{
  "success": true,
  "data": {
    "playerId": "player_123",
    "coinBalance": 400,
    "transactions": [
      {
        "transactionType": "spend",
        "amount": -200,
        "balance": 400,
        "source": "purchase",
        "description": "Purchased Traditional Batik Cloth",
        "createdAt": "2024-01-17T10:30:00.000Z"
      },
      ...
    ]
  }
}
```

#### GET /api/game/products
Get active products for in-game display
```json
Query Parameters:
- category: string (optional)
- minPrice: number (optional)
- maxPrice: number (optional)

Response:
{
  "success": true,
  "count": 10,
  "data": [
    {
      "_id": "product_id",
      "name": "Traditional Batik Cloth",
      "description": "Handmade batik with traditional patterns",
      "price": 150000,
      "images": ["cloudinary_url"],
      "category": "Textiles",
      "stock": 5,
      "craftsman": {
        "_id": "craftsman_id",
        "storeName": "Batik Nusantara"
      }
    },
    ...
  ]
}
```

### 4. Real-time Notifications
**Updated: `config/socket.js`**
Added notification events:
- `COIN_EARNED: 'coin:earned'`
- `COIN_SPENT: 'coin:spent'`

Game controller emits real-time notifications when coins are earned/spent.

---

## ✅ Phase 4: File Storage (Cloudinary) - COMPLETED

### 1. Cloudinary Service
**Created: `utils/cloudinaryService.js`**

**Configuration:**
Environment variables required:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

**Storage Configurations:**

#### Product Image Storage
- Folder: `kriya-quest/products`
- Format: Auto (converts to optimal format)
- Max dimensions: 800x800px
- Quality: Auto (optimized for web)
- Allowed formats: jpg, jpeg, png, gif, webp

#### 3D Model Storage
- Folder: `kriya-quest/models`
- Resource type: raw (for non-image files)
- Max file size: 50MB
- Allowed formats: .glb, .gltf, .obj, .fbx

**Middleware:**
- `uploadProductImage` - Multer middleware for single image upload (5MB limit)
- `upload3DModel` - Multer middleware for single 3D model upload (50MB limit)

**Helper Functions:**
- `deleteFile(publicId)` - Delete image from Cloudinary
- `deleteRawFile(publicId)` - Delete raw file (3D model) from Cloudinary

### 2. Product Model Updates
**Updated: `models/Product.js`**
Added fields:
- `imagePublicId` (String) - Cloudinary public ID for image tracking
- `model3dPublicId` (String) - Cloudinary public ID for 3D model tracking

Purpose: Enable deletion of old files when products are updated/removed

### 3. Product Controller Updates
**Updated: `controllers/productController.js`**

#### Create Product
- Uses `req.file.path` (Cloudinary URL) instead of local file path
- Stores `req.file.filename` (public_id) in `imagePublicId` field

#### Update Product
- Deletes old image from Cloudinary before uploading new one
- Uses `deleteFile(product.imagePublicId)` helper
- Updates with new Cloudinary URL and public_id

#### Delete Product
- Should be updated to delete associated Cloudinary files (TODO)

### 4. Product Routes Updates
**Updated: `routes/productRoutes.js`**
Changed middleware from local `upload` to `uploadProductImage` from cloudinaryService

---

## 🚀 Deployment Status

### Backend (Heroku)
- ✅ Deployed to: `https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com`
- ✅ Version: v18
- ✅ Dependencies installed: cloudinary, multer-storage-cloudinary
- ✅ Game endpoints active: `/api/game`
- ⚠️ Cloudinary credentials NOT SET (see Configuration section)

### Frontend (Vercel)
- ✅ Deployed to: `https://kriya-quest-dashboard-dd2f4ir6q-kblim10s-projects.vercel.app`
- ✅ SPA routing configured (vercel.json)
- ✅ Login connected to production API
- 📝 Game integration UI not yet implemented (coin balance, transaction history)

---

## ⚙️ Configuration Required

### 1. Set Cloudinary Environment Variables on Heroku
```bash
heroku config:set CLOUDINARY_CLOUD_NAME=your_cloud_name --app kriya-quest-backend
heroku config:set CLOUDINARY_API_KEY=your_api_key --app kriya-quest-backend
heroku config:set CLOUDINARY_API_SECRET=your_api_secret --app kriya-quest-backend
```

**Get credentials from:** https://cloudinary.com/console

### 2. Update Frontend Environment Variables
Create `.env` file in `d:\web kriya quest\`:
```env
VITE_API_URL=https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com
VITE_WS_URL=https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com
```

---

## 🧪 Testing Checklist

### Game Integration Tests
- [ ] Test customer sync from game (POST /api/game/sync-customer)
- [ ] Test earn coins (POST /api/game/earn-coins)
- [ ] Test spend coins (POST /api/game/spend-coins)
- [ ] Test balance query (GET /api/game/balance/:playerId)
- [ ] Test product catalog (GET /api/game/products)
- [ ] Verify real-time notifications (Socket.IO coin events)
- [ ] Test insufficient balance error handling

### Cloudinary File Upload Tests
- [ ] Configure Cloudinary credentials
- [ ] Login as craftsman
- [ ] Create product with image upload
- [ ] Verify image stored in Cloudinary console
- [ ] Edit product with new image
- [ ] Verify old image deleted from Cloudinary
- [ ] Test 3D model upload (if endpoint implemented)

### Integration Tests
- [ ] Complete game purchase flow (earn coins → spend coins → verify order)
- [ ] Test coin refund on order cancellation
- [ ] Verify transaction history accuracy
- [ ] Test concurrent coin transactions (race conditions)

---

## 📋 Pending Tasks

### High Priority
1. **Configure Cloudinary credentials on Heroku** - Required for file uploads to work
2. **Test game API endpoints** - Verify coin system works correctly
3. **Create admin user** - Still blocked by MongoDB access (needs manual insert)

### Medium Priority
4. **Frontend game integration UI:**
   - Display coin balance in customer dashboard
   - Transaction history component
   - Product purchase with coin deduction
   - Real-time coin notifications (backend ready, needs frontend handler)

5. **Complete product deletion:**
   - Update `productController.deleteProduct()` to call `deleteFile()` and `deleteRawFile()`

6. **3D model upload endpoints:**
   - Add route for 3D model upload
   - Create UI for model management

### Low Priority
7. **Admin coin management:**
   - Admin panel for viewing all transactions
   - Manual coin adjustment (add/deduct coins)
   - Transaction analytics

8. **Game integration enhancements:**
   - Quest completion webhooks
   - Achievement unlock rewards
   - Daily login bonus
   - Referral system

---

## 🔧 Technical Notes

### Coin Transaction Atomicity
The `CoinTransaction.recordTransaction()` method uses MongoDB transactions to ensure atomic balance updates:
1. Check current balance
2. Validate sufficient funds (for spend operations)
3. Update user's coinBalance
4. Create transaction record with balance snapshot

This prevents race conditions and ensures data consistency.

### Cloudinary File Management
- Images are automatically optimized (format, quality, dimensions)
- Public IDs are stored in database for deletion tracking
- Old files are deleted before uploading new ones
- Max upload size: 5MB (images), 50MB (3D models)

### Socket.IO Real-time Updates
Game controller uses `emitToUser()` helper to send real-time notifications:
```javascript
emitToUser(user._id.toString(), NotificationEvents.COIN_EARNED, {
  title: 'Coins Earned!',
  message: `You earned ${transaction.amount} coins`,
  transaction: transaction
});
```

Frontend needs to listen for these events and display toasts.

---

## 📦 Package Updates

### Backend (package.json)
Added dependencies:
```json
"cloudinary": "^1.41.0",
"multer-storage-cloudinary": "^4.0.0"
```

### Frontend (package.json)
No changes in this phase (game UI pending)

---

## 🌐 API Documentation

### Base URL
Production: `https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com`

### Game API Endpoints Summary
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/game/sync-customer | Public | Sync customer from game |
| POST | /api/game/earn-coins | Public | Award coins to player |
| POST | /api/game/spend-coins | Public | Deduct coins from player |
| GET | /api/game/balance/:playerId | Public | Get balance + transactions |
| GET | /api/game/products | Public | Get active products |

**Note:** Game endpoints are public (no JWT required) to allow Godot game client access. Consider implementing API key authentication for production security.

---

## 🎮 Godot Integration Example

```gdscript
# Godot HTTPRequest example for earning coins
func earn_coins(player_id: String, amount: int, quest_id: String):
    var http_request = HTTPRequest.new()
    add_child(http_request)
    http_request.request_completed.connect(_on_earn_coins_completed)
    
    var url = "https://kriya-quest-backend-f2ef5ddc0cc7.herokuapp.com/api/game/earn-coins"
    var headers = ["Content-Type: application/json"]
    var body = JSON.stringify({
        "playerId": player_id,
        "amount": amount,
        "source": "quest",
        "referenceId": quest_id,
        "description": "Completed quest",
        "metadata": {
            "questId": quest_id
        }
    })
    
    http_request.request(url, headers, HTTPClient.METHOD_POST, body)

func _on_earn_coins_completed(result, response_code, headers, body):
    var json = JSON.parse_string(body.get_string_from_utf8())
    if response_code == 200 and json.success:
        print("Coins earned! New balance: ", json.data.newBalance)
        # Update UI, show notification, etc.
    else:
        print("Error earning coins: ", json.message)
```

---

## 🔐 Security Considerations

### Current Status
- Game endpoints are public (no authentication)
- No rate limiting implemented
- No API key validation

### Recommended Improvements
1. **API Key Authentication:**
   - Generate API key for Godot game client
   - Validate key in game middleware
   - Store key securely in game config

2. **Rate Limiting:**
   - Implement rate limiting on game endpoints
   - Prevent abuse (spam earn coins, etc.)

3. **Transaction Validation:**
   - Verify quest completion server-side
   - Validate achievement unlock criteria
   - Prevent client-side manipulation

4. **Encryption:**
   - Use HTTPS for all game-backend communication (already implemented)
   - Consider signing game requests with HMAC

---

## 📊 Database Schema Changes

### New Collection: CoinTransactions
```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: User),
  transactionType: String (earn|spend|refund|admin_adjustment),
  amount: Number,
  balance: Number,
  source: String,
  referenceId: String,
  description: String,
  metadata: Object,
  createdAt: Date
}
```

### Updated Collection: Users
```javascript
{
  // Existing fields...
  coinBalance: Number (default: 0),
  gameData: {
    playerId: String (unique),
    level: Number (default: 1),
    experience: Number (default: 0),
    lastLogin: Date,
    achievements: [String],
    completedQuests: [String]
  }
}
```

### Updated Collection: Products
```javascript
{
  // Existing fields...
  imagePublicId: String,
  model3dPublicId: String
}
```

---

## ✅ Implementation Complete

Phase 3 (Game Integration) and Phase 4 (File Storage) backend implementations are complete and deployed. Next steps:
1. Configure Cloudinary credentials
2. Test all endpoints
3. Implement frontend game integration UI
4. Add security enhancements (API key, rate limiting)

**Deployment Date:** January 17, 2025
**Version:** 1.1.0
**Status:** Backend Complete, Frontend Pending
