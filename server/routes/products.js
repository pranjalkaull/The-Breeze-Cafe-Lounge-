const express = require('express');
const router = express.Router();
const {
  getAll,
  getOne,
  create,
  update,
  remove,
  toggleAvailability,
  reorder,
} = require('../controllers/productController');
const { protect, adminOrManager } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

// GET /api/products — public
router.get('/', getAll);

// POST /api/products — protected + upload
router.post('/', protect, adminOrManager, uploadSingle, create);

// PUT /api/products/reorder — must be before /:id
router.put('/reorder', protect, adminOrManager, reorder);

// PUT /api/products/:id/toggle
router.put('/:id/toggle', protect, adminOrManager, toggleAvailability);

// GET /api/products/:id — public
router.get('/:id', getOne);

// PUT /api/products/:id — protected + upload
router.put('/:id', protect, adminOrManager, uploadSingle, update);

// DELETE /api/products/:id
router.delete('/:id', protect, adminOrManager, remove);

module.exports = router;
