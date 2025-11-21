const express = require('express');
const router = express.Router();
const { getAllStores, getStore } = require('../controllers/storeController');

// Public routes (untuk game map)
router.get('/', getAllStores);
router.get('/:id', getStore);

module.exports = router;
