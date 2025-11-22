const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const Product = require('../models/Product');
const { emitToUser, NotificationEvents } = require('../config/socket');

// @desc    Sync customer from game (register atau update)
// @route   POST /api/game/sync-customer
// @access  Public (dari game Godot dengan game secret key)
exports.syncCustomer = async (req, res, next) => {
  try {
    const { playerId, name, email, level, experience, achievements, completedQuests } = req.body;

    // Validate required fields
    if (!playerId || !name || !email) {
      return res.status(400).json({
        success: false,
        message: 'playerId, name, dan email wajib diisi'
      });
    }

    // Find or create customer
    let user = await User.findOne({ 
      $or: [
        { 'gameData.playerId': playerId },
        { email: email }
      ]
    });

    if (user) {
      // Update existing user
      user.name = name;
      user.gameData = {
        playerId,
        level: level || user.gameData?.level || 1,
        experience: experience || user.gameData?.experience || 0,
        lastLogin: new Date(),
        achievements: achievements || user.gameData?.achievements || [],
        completedQuests: completedQuests || user.gameData?.completedQuests || []
      };
      await user.save();
    } else {
      // Create new customer
      user = await User.create({
        name,
        email,
        password: `game_${playerId}_${Date.now()}`, // Random password
        phoneNumber: `+62${Math.floor(Math.random() * 1000000000)}`, // Dummy phone
        role: 'customer',
        coinBalance: 0,
        gameData: {
          playerId,
          level: level || 1,
          experience: experience || 0,
          lastLogin: new Date(),
          achievements: achievements || [],
          completedQuests: completedQuests || []
        }
      });
    }

    res.status(200).json({
      success: true,
      message: user ? 'Customer data synced' : 'New customer created',
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        coinBalance: user.coinBalance,
        gameData: user.gameData
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Earn coins (dari game quest/achievement)
// @route   POST /api/game/earn-coins
// @access  Public (dari game dengan playerId)
exports.earnCoins = async (req, res, next) => {
  try {
    const { playerId, amount, source, referenceId, description, metadata } = req.body;

    // Validate
    if (!playerId || !amount || !source || !description) {
      return res.status(400).json({
        success: false,
        message: 'playerId, amount, source, dan description wajib diisi'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount harus lebih dari 0'
      });
    }

    // Find user by playerId
    const user = await User.findOne({ 'gameData.playerId': playerId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Player tidak ditemukan'
      });
    }

    // Record transaction
    const transaction = await CoinTransaction.recordTransaction({
      userId: user._id,
      type: 'earn',
      amount,
      source,
      referenceId,
      description,
      metadata
    });

    // Emit real-time notification
    emitToUser(user._id, NotificationEvents.COIN_EARNED, {
      amount,
      balance: transaction.balance,
      description
    });

    res.status(200).json({
      success: true,
      message: 'Coins earned successfully',
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        newBalance: transaction.balance
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Spend coins (pembelian produk di game)
// @route   POST /api/game/spend-coins
// @access  Public (dari game dengan playerId)
exports.spendCoins = async (req, res, next) => {
  try {
    const { playerId, amount, productId, description } = req.body;

    // Validate
    if (!playerId || !amount || !productId || !description) {
      return res.status(400).json({
        success: false,
        message: 'playerId, amount, productId, dan description wajib diisi'
      });
    }

    // Find user
    const user = await User.findOne({ 'gameData.playerId': playerId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Player tidak ditemukan'
      });
    }

    // Check balance
    const currentBalance = await CoinTransaction.getUserBalance(user._id);
    if (currentBalance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Saldo coin tidak mencukupi',
        data: {
          currentBalance,
          required: amount,
          shortfall: amount - currentBalance
        }
      });
    }

    // Get product info
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    // Record transaction
    const transaction = await CoinTransaction.recordTransaction({
      userId: user._id,
      type: 'spend',
      amount,
      source: 'order_payment',
      referenceId: productId,
      description,
      metadata: {
        productName: product.name,
        orderId: null // Will be updated when order is created
      }
    });

    res.status(200).json({
      success: true,
      message: 'Coins spent successfully',
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        newBalance: transaction.balance,
        product: {
          id: product._id,
          name: product.name,
          price: product.price
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get user coin balance dan transaction history
// @route   GET /api/game/balance/:playerId
// @access  Public (dari game)
exports.getBalance = async (req, res, next) => {
  try {
    const { playerId } = req.params;

    const user = await User.findOne({ 'gameData.playerId': playerId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Player tidak ditemukan'
      });
    }

    // Get recent transactions
    const transactions = await CoinTransaction.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('transactionType amount balance source description createdAt metadata');

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        playerId: user.gameData.playerId,
        name: user.name,
        coinBalance: user.coinBalance,
        transactions
      }
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get active products untuk ditampilkan di game
// @route   GET /api/game/products
// @access  Public
exports.getGameProducts = async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice, limit = 20 } = req.query;

    const filter = { status: 'active' };

    if (category) {
      filter.category = category;
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(filter)
      .populate('artisan', 'name storeName gameLocation')
      .limit(Number(limit))
      .select('name description price imageUrl category stock artisan')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });

  } catch (error) {
    next(error);
  }
};

// @desc    WebSocket: Update player status
// @route   WS event handler
exports.updatePlayerStatus = async (userId, status) => {
  try {
    await User.findByIdAndUpdate(userId, {
      'gameData.lastLogin': new Date(),
      'gameData.status': status
    });
  } catch (error) {
    console.error('Error updating player status:', error);
  }
};
