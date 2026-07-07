const Category = require('../models/Category');

/**
 * GET /api/categories
 * Public
 */
const getAll = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, createdAt: 1 });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/categories
 * Protected — adminOrManager
 */
const create = async (req, res, next) => {
  try {
    const { name, icon, sortOrder, isActive } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: 'Category name is required' });
    }

    const category = await Category.create({ name, icon, sortOrder, isActive });
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/categories/:id
 * Protected — adminOrManager
 */
const update = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    res.json({ success: true, category });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/categories/:id
 * Protected — adminOrManager
 */
const remove = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/categories/reorder
 * Protected — adminOrManager
 * Body: { orderedIds: ['id1', 'id2', ...] }
 */
const reorder = async (req, res, next) => {
  try {
    const { orderedIds } = req.body;

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: 'orderedIds array is required' });
    }

    const bulkOps = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { sortOrder: index } },
      },
    }));

    await Category.bulkWrite(bulkOps);

    const categories = await Category.find().sort({ sortOrder: 1 });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, create, update, remove, reorder };
