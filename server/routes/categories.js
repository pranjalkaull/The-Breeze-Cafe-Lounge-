const express = require('express');
const router = express.Router();
const { getAll, create, update, remove, reorder } = require('../controllers/categoryController');
const { protect, adminOrManager } = require('../middleware/auth');

// GET /api/categories — public
router.get('/', getAll);

// POST /api/categories — protected
router.post('/', protect, adminOrManager, create);

// PUT /api/categories/reorder — must be before /:id to avoid conflict
router.put('/reorder', protect, adminOrManager, reorder);

// PUT /api/categories/:id
router.put('/:id', protect, adminOrManager, update);

// DELETE /api/categories/:id
router.delete('/:id', protect, adminOrManager, remove);

module.exports = router;
