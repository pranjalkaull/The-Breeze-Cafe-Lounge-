const express = require('express');
const router = express.Router();
const {
  getSummary,
  getSales,
  getPopularItems,
  getRevenueByCategory,
  getPeakHours,
} = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

// All analytics routes are admin only
router.get('/summary', protect, adminOnly, getSummary);
router.get('/sales', protect, adminOnly, getSales);
router.get('/popular-items', protect, adminOnly, getPopularItems);
router.get('/revenue-by-category', protect, adminOnly, getRevenueByCategory);
router.get('/peak-hours', protect, adminOnly, getPeakHours);

module.exports = router;
