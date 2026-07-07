const Order = require('../models/Order');

/**
 * GET /api/analytics/summary
 * Protected — adminOnly
 */
const getSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const [
      todayOrders,
      todayRevenue,
      pendingCount,
      completedCount,
      totalOrders,
    ] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: startOfToday, $lt: endOfToday } }),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfToday, $lt: endOfToday },
            status: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: null, revenue: { $sum: '$total' } } },
      ]),
      Order.countDocuments({ status: { $in: ['received', 'preparing', 'ready'] } }),
      Order.countDocuments({ status: 'served' }),
      Order.countDocuments(),
    ]);

    res.json({
      success: true,
      summary: {
        todayOrderCount: todayOrders,
        todayRevenue: todayRevenue[0]?.revenue || 0,
        pendingOrderCount: pendingCount,
        completedOrderCount: completedCount,
        totalOrders,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/sales?period=daily|weekly|monthly
 * Protected — adminOnly
 */
const getSales = async (req, res, next) => {
  try {
    const { period = 'daily' } = req.query;
    const now = new Date();
    let matchStage, groupStage, dateField, limit;

    if (period === 'daily') {
      // Last 7 days
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      matchStage = { createdAt: { $gte: start }, status: { $ne: 'cancelled' } };
      groupStage = {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
        },
      };
      limit = 7;
    } else if (period === 'weekly') {
      // Last 8 weeks
      const start = new Date(now);
      start.setDate(start.getDate() - 56);
      matchStage = { createdAt: { $gte: start }, status: { $ne: 'cancelled' } };
      groupStage = {
        _id: {
          year: { $year: '$createdAt' },
          week: { $week: '$createdAt' },
        },
      };
      limit = 8;
    } else {
      // monthly — last 12 months
      const start = new Date(now);
      start.setMonth(start.getMonth() - 11);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      matchStage = { createdAt: { $gte: start }, status: { $ne: 'cancelled' } };
      groupStage = {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
      };
      limit = 12;
    }

    const results = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          ...groupStage,
          revenue: { $sum: '$total' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
      { $limit: limit },
    ]);

    // Format results
    const sales = results.map((r) => {
      let date;
      if (period === 'daily') {
        date = `${r._id.year}-${String(r._id.month).padStart(2, '0')}-${String(r._id.day).padStart(2, '0')}`;
      } else if (period === 'weekly') {
        date = `${r._id.year}-W${String(r._id.week).padStart(2, '0')}`;
      } else {
        date = `${r._id.year}-${String(r._id.month).padStart(2, '0')}`;
      }
      return { date, revenue: parseFloat(r.revenue.toFixed(2)), orderCount: r.orderCount };
    });

    res.json({ success: true, period, sales });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/popular-items
 * Protected — adminOnly
 * Top 10 products by quantity ordered
 */
const getPopularItems = async (req, res, next) => {
  try {
    const results = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
    ]);

    res.json({ success: true, popularItems: results });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/revenue-by-category
 * Protected — adminOnly
 */
const getRevenueByCategory = async (req, res, next) => {
  try {
    const results = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      { $unwind: { path: '$productInfo', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'productInfo.category',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$categoryInfo._id',
          categoryName: { $first: '$categoryInfo.name' },
          categoryIcon: { $first: '$categoryInfo.icon' },
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          totalQuantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { totalRevenue: -1 } },
    ]);

    res.json({ success: true, revenueByCategory: results });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/peak-hours
 * Protected — adminOnly
 */
const getPeakHours = async (req, res, next) => {
  try {
    const results = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { hour: { $hour: '$createdAt' } },
          orderCount: { $sum: 1 },
          revenue: { $sum: '$total' },
        },
      },
      { $sort: { '_id.hour': 1 } },
    ]);

    // Fill in all 24 hours with zero if missing
    const hourMap = {};
    results.forEach((r) => {
      hourMap[r._id.hour] = { orderCount: r.orderCount, revenue: r.revenue };
    });

    const peakHours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: `${hour.toString().padStart(2, '0')}:00`,
      orderCount: hourMap[hour]?.orderCount || 0,
      revenue: hourMap[hour]?.revenue || 0,
    }));

    res.json({ success: true, peakHours });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getSales, getPopularItems, getRevenueByCategory, getPeakHours };
