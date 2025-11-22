const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama wajib diisi'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email wajib diisi'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email tidak valid']
  },
  password: {
    type: String,
    required: [true, 'Password wajib diisi'],
    minlength: 6,
    select: false
  },
  phoneNumber: {
    type: String,
    required: [true, 'Nomor HP wajib diisi']
  },
  coinBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  gameData: {
    playerId: String,
    level: { type: Number, default: 1 },
    experience: { type: Number, default: 0 },
    lastLogin: Date,
    achievements: [String],
    completedQuests: [String]
  },
  role: {
    type: String,
    enum: ['admin', 'craftsman', 'customer'],
    required: [true, 'Role wajib diisi']
  },
  
  // Khusus Craftsman - Store Profile
  storeName: {
    type: String,
    required: function() { return this.role === 'craftsman'; }
  },
  storeCategory: {
    type: String,
    default: 'Kerajinan Tangan'
  },
  storeDescription: {
    type: String
  },
  gameLocation: {
    type: String, // Alamat jalan fiktif untuk game (tanpa GPS)
    required: function() { return this.role === 'craftsman'; }
  },
  realLocation: {
    type: String, // Alamat fisik lengkap
    required: function() { return this.role === 'craftsman'; }
  },
  district: {
    type: String,
    default: 'Tanjung Karang Pusat'
  },
  gpsCoordinates: {
    latitude: { type: String },
    longitude: { type: String }
  },
  openHours: {
    type: String,
    default: 'Senin-Jumat: 09:00-17:00'
  },
  
  // Khusus Customer - Saved Addresses
  savedAddresses: [{
    id: String,
    label: String, // Rumah, Kantor, Kost
    recipient: String,
    phone: String,
    address: String, // Alamat lengkap
    district: String,
    city: { type: String, default: 'Bandar Lampung' },
    province: { type: String, default: 'Lampung' },
    postalCode: String,
    notes: String,
    isDefault: { type: Boolean, default: false }
  }],
  
  // Customer Statistics
  totalOrders: {
    type: Number,
    default: 0
  },
  totalSpending: {
    type: Number,
    default: 0
  },
  
  // Game Integration
  gameUsername: String,
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Hash password sebelum save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method untuk compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method untuk get public profile (tanpa password)
userSchema.methods.getPublicProfile = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', userSchema);
