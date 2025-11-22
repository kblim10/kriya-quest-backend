const express = require('express');
const router = express.Router();
const {
  syncCustomer,
  earnCoins,
  spendCoins,
  getBalance,
  getGameProducts
} = require('../controllers/gameController');

// Public routes untuk game integration
router.post('/sync-customer', syncCustomer);
router.post('/earn-coins', earnCoins);
router.post('/spend-coins', spendCoins);
router.get('/balance/:playerId', getBalance);
router.get('/products', getGameProducts);

module.exports = router;
