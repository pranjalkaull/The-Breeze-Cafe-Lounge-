const express = require('express');
const router = express.Router();
const {
  create,
  getLive,
  getAll,
  getOne,
  updateStatus,
  getOrdersByTable,
  cancel,
} = require('../controllers/orderController');
const { protect, adminOrManager } = require('../middleware/auth');

// POST /api/orders — public
router.post('/', create);

// GET /api/orders/live — protected
router.get('/live', protect, adminOrManager, getLive);

// GET /api/orders/table/:tableNumber — public
router.get('/table/:tableNumber', getOrdersByTable);

// GET /api/orders — protected
router.get('/', protect, adminOrManager, getAll);

// GET /api/orders/:id — protected
router.get('/:id', protect, adminOrManager, getOne);

// PUT /api/orders/:id/status — protected
router.put('/:id/status', protect, adminOrManager, updateStatus);

// DELETE /api/orders/:id — protected (cancel)
router.delete('/:id', protect, adminOrManager, cancel);

module.exports = router;
