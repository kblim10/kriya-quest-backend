const mongoose = require('mongoose');

const inviteTokenSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['craftsman'],
    default: 'craftsman',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'used', 'expired', 'revoked'],
    default: 'pending'
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  usedAt: {
    type: Date
  },
  usedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  revokedAt: {
    type: Date
  },
  revokedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index untuk query performance
inviteTokenSchema.index({ status: 1, expiresAt: 1 });
inviteTokenSchema.index({ email: 1 });

// Method untuk check apakah token valid
inviteTokenSchema.methods.isValid = function() {
  return this.status === 'pending' && this.expiresAt > new Date();
};

// Method untuk mark token as used
inviteTokenSchema.methods.markAsUsed = function(userId) {
  this.status = 'used';
  this.usedAt = new Date();
  this.usedBy = userId;
  return this.save();
};

// Method untuk revoke token
inviteTokenSchema.methods.revoke = function(adminId) {
  this.status = 'revoked';
  this.revokedAt = new Date();
  this.revokedBy = adminId;
  return this.save();
};

// Static method untuk auto-expire tokens
inviteTokenSchema.statics.expireOldTokens = async function() {
  const result = await this.updateMany(
    {
      status: 'pending',
      expiresAt: { $lt: new Date() }
    },
    {
      $set: { status: 'expired' }
    }
  );
  return result;
};

module.exports = mongoose.model('InviteToken', inviteTokenSchema);
