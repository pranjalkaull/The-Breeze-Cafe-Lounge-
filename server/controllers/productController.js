const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');

const uploadsDir = path.join(__dirname, '..', 'uploads');

// Helper to delete image file from disk
const deleteImageFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, (err) => {
      if (err) console.error('Error deleting file:', err.message);
    });
  }
};

/**
 * GET /api/products
 * Public
 * Query: category (ObjectId), available (true/false)
 */
const getAll = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.available !== undefined) {
      filter.isAvailable = req.query.available === 'true';
    }

    const products = await Product.find(filter)
      .populate({ path: 'category', select: 'name icon sortOrder' })
      .sort({ sortOrder: 1 });

    // Sort by category sortOrder then product sortOrder
    products.sort((a, b) => {
      const catA = a.category ? a.category.sortOrder : 0;
      const catB = b.category ? b.category.sortOrder : 0;
      if (catA !== catB) return catA - catB;
      return a.sortOrder - b.sortOrder;
    });

    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products/:id
 * Public
 */
const getOne = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name icon');
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/products
 * Protected — adminOrManager
 * Multipart/form-data (image optional)
 */
const create = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      discountedPrice,
      discountStartTime,
      discountEndTime,
      category,
      isVeg,
      badges,
      isAvailable,
      sortOrder,
      gstPercent,
    } = req.body;

    if (!name || !price || !category) {
      // Clean up uploaded file if validation fails
      if (req.file) deleteImageFile(req.file.filename);
      return res
        .status(400)
        .json({ success: false, message: 'Name, price and category are required' });
    }

    const productData = {
      name,
      description,
      price: Number(price),
      category,
      isVeg: isVeg !== undefined ? isVeg === 'true' || isVeg === true : true,
      isAvailable: isAvailable !== undefined ? isAvailable === 'true' || isAvailable === true : true,
      sortOrder: sortOrder ? Number(sortOrder) : 0,
      gstPercent: gstPercent ? Number(gstPercent) : 5,
    };

    if (discountedPrice) productData.discountedPrice = Number(discountedPrice);
    if (discountStartTime) productData.discountStartTime = new Date(discountStartTime);
    if (discountEndTime) productData.discountEndTime = new Date(discountEndTime);
    if (badges) {
      productData.badges = Array.isArray(badges) ? badges : JSON.parse(badges);
    }
    if (req.file) productData.image = req.file.filename;

    const product = await Product.create(productData);
    const populated = await product.populate('category', 'name icon');

    res.status(201).json({ success: true, product: populated });
  } catch (err) {
    if (req.file) deleteImageFile(req.file.filename);
    next(err);
  }
};

/**
 * PUT /api/products/:id
 * Protected — adminOrManager
 * Multipart/form-data (image optional)
 */
const update = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      if (req.file) deleteImageFile(req.file.filename);
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const updates = { ...req.body };

    // Parse numeric fields
    if (updates.price !== undefined) updates.price = Number(updates.price);
    if (updates.discountedPrice !== undefined) updates.discountedPrice = Number(updates.discountedPrice);
    if (updates.sortOrder !== undefined) updates.sortOrder = Number(updates.sortOrder);
    if (updates.gstPercent !== undefined) updates.gstPercent = Number(updates.gstPercent);

    // Parse boolean fields
    if (updates.isVeg !== undefined) updates.isVeg = updates.isVeg === 'true' || updates.isVeg === true;
    if (updates.isAvailable !== undefined)
      updates.isAvailable = updates.isAvailable === 'true' || updates.isAvailable === true;

    // Parse badges
    if (updates.badges && typeof updates.badges === 'string') {
      updates.badges = JSON.parse(updates.badges);
    }

    // Handle new image upload
    if (req.file) {
      // Delete old image
      if (product.image) deleteImageFile(product.image);
      updates.image = req.file.filename;
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('category', 'name icon');

    res.json({ success: true, product: updated });
  } catch (err) {
    if (req.file) deleteImageFile(req.file.filename);
    next(err);
  }
};

/**
 * DELETE /api/products/:id
 * Protected — adminOrManager
 */
const remove = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    // Delete image from disk
    if (product.image) deleteImageFile(product.image);

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/products/:id/toggle
 * Protected — adminOrManager
 */
const toggleAvailability = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    product.isAvailable = !product.isAvailable;
    await product.save();

    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/products/reorder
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

    await Product.bulkWrite(bulkOps);

    res.json({ success: true, message: 'Products reordered successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getOne, create, update, remove, toggleAvailability, reorder };
