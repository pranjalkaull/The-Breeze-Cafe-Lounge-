const express = require('express');
const router = express.Router();
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect, adminOnly } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

// GET /api/settings — public
router.get('/', getSettings);

// PUT /api/settings — admin only + logo upload
router.put('/', protect, adminOnly, uploadSingle, updateSettings);

module.exports = router;
