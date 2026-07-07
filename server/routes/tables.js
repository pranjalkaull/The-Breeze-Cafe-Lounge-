const express = require('express');
const router = express.Router();
const {
  getAll,
  create,
  update,
  remove,
  downloadQR,
  getPublicTables,
} = require('../controllers/tableController');
const { protect, adminOrManager } = require('../middleware/auth');

// GET /api/tables/public — public
router.get('/public', getPublicTables);

// GET /api/tables — protected
router.get('/', protect, adminOrManager, getAll);

// POST /api/tables — protected
router.post('/', protect, adminOrManager, create);

// GET /api/tables/:id/qr — protected
router.get('/:id/qr', protect, adminOrManager, downloadQR);

// PUT /api/tables/:id — protected
router.put('/:id', protect, adminOrManager, update);

// DELETE /api/tables/:id — protected
router.delete('/:id', protect, adminOrManager, remove);

module.exports = router;
