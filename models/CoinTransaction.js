const mongoose = require('mongoose');

const coinTransactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  transactionType: {
    type: String,
    enum: ['earn', 'spend', 'refund', 'admin_adjustment'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  balance: {
    type: Number,
    required: true // Balance after this transaction
  },
  source: {
    type: String,
    enum: ['game_quest', 'game_achievement', 'order_payment', 'order_refund', 'admin'],
    required: true
  },
  referenceId: {
    type: String, // Order ID, Quest ID, Achievement ID, etc.
    sparse: true
  },
  description: {
    type: String,
    required: true
  },
  metadata: {
    questName: String,
    achievementName: String,
    orderId: String,
    productName: String,
    adminNote: String
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
coinTransactionSchema.index({ user: 1, createdAt: -1 });
coinTransactionSchema.index({ referenceId: 1 });
coinTransactionSchema.index({ transactionType: 1, createdAt: -1 });

// Static method to get user balance
coinTransactionSchema.statics.getUserBalance = async function(userId) {
  const lastTransaction = await this.findOne({ user: userId })
    .sort({ createdAt: -1 })
    .select('balance');
  
  return lastTransaction ? lastTransaction.balance : 0;
};

// Static method to record transaction
coinTransactionSchema.statics.recordTransaction = async function(data) {
  const { userId, type, amount, source, referenceId, description, metadata } = data;
  
  // Get current balance
  const currentBalance = await this.getUserBalance(userId);
  
  // Calculate new balance
  let newBalance;
  if (type === 'earn' || type === 'refund') {
    newBalance = currentBalance + amount;
  } else if (type === 'spend') {
    if (currentBalance < amount) {
      throw new Error('Insufficient coin balance');
    }
    newBalance = currentBalance - amount;
  } else {
    newBalance = currentBalance + amount; // admin_adjustment can be negative
  }
  
  // Create transaction record
  const transaction = await this.create({
    user: userId,
    transactionType: type,
    amount: Math.abs(amount),
    balance: newBalance,
    source,
    referenceId,
    description,
    metadata
  });
  
  // Update user's coin balance
  await mongoose.model('User').findByIdAndUpdate(userId, {
    coinBalance: newBalance
  });
  
  return transaction;
};

module.exports = mongoose.model('CoinTransaction', coinTransactionSchema);
