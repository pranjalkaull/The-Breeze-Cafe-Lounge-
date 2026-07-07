const Order = require('../models/Order');
const Settings = require('../models/Settings');

/**
 * POST /api/orders
 * Public — customers place orders
 */
const create = async (req, res, next) => {
  try {
    const { tableNumber, tableId, items, paymentMethod, notes } = req.body;

    if (!tableNumber || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'tableNumber and items are required',
      });
    }

    // Fetch settings for GST & service charge
    const settings = await Settings.getSingleton();
    const gstPercent = settings.gstPercent || 5;
    const serviceChargePercent = settings.serviceChargePercent || 0;

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const gst = parseFloat(((subtotal * gstPercent) / 100).toFixed(2));
    const serviceCharge = parseFloat(((subtotal * serviceChargePercent) / 100).toFixed(2));
    const total = parseFloat((subtotal + gst + serviceCharge).toFixed(2));

    const order = await Order.create({
      tableNumber,
      tableId: tableId || undefined,
      items,
      subtotal,
      gst,
      serviceCharge,
      total,
      paymentMethod: paymentMethod || 'cash',
      notes: notes || '',
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/live
 * Protected — adminOrManager
 * Orders in active statuses: received, preparing, ready
 */
const getLive = async (req, res, next) => {
  try {
    const orders = await Order.find({
      status: { $in: ['received', 'preparing', 'ready'] },
    }).sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders
 * Protected — adminOrManager
 * Optional query: status, startDate, endDate, page
 */
const getAll = async (req, res, next) => {
  try {
    const { status, startDate, endDate, page = 1 } = req.query;
    const limit = 50;
    const skip = (parseInt(page) - 1) * limit;

    const filter = {};
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      orders,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/:id
 * Protected — adminOrManager
 */
const getOne = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/orders/:id/status
 * Protected — adminOrManager
 */
const updateStatus = async (req, res, next) => {
  try {
    const { status, isPaid, paymentMethod } = req.body;

    const validStatuses = ['received', 'preparing', 'ready', 'served', 'cancelled'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const updates = {};
    if (status) updates.status = status;
    if (isPaid !== undefined) updates.isPaid = isPaid;
    if (paymentMethod) updates.paymentMethod = paymentMethod;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/table/:tableNumber
 * Public — customer status view
 */
const getOrdersByTable = async (req, res, next) => {
  try {
    const tableNumber = parseInt(req.params.tableNumber, 10);
    if (isNaN(tableNumber)) {
      return res.status(400).json({ success: false, message: 'Invalid table number' });
    }

    const orders = await Order.find({ tableNumber })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/orders/:id
 * Protected — adminOrManager
 * Sets status to cancelled
 */
const cancel = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.json({ success: true, order, message: 'Order cancelled successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { create, getLive, getAll, getOne, updateStatus, getOrdersByTable, cancel };
