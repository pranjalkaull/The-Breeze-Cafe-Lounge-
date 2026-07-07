const path = require('path');
const fs = require('fs');
const qrcode = require('qrcode');
const Table = require('../models/Table');

const uploadsDir = path.join(__dirname, '..', 'uploads');

/**
 * GET /api/tables/public
 * Public — returns active table numbers
 */
const getPublicTables = async (req, res, next) => {
  try {
    const tables = await Table.find({ isActive: true })
      .select('tableNumber')
      .sort({ tableNumber: 1 });
    res.json({ success: true, tables });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tables
 * Protected — adminOrManager
 */
const getAll = async (req, res, next) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    res.json({ success: true, tables });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/tables
 * Protected — adminOrManager
 */
const create = async (req, res, next) => {
  try {
    const { tableNumber, isActive } = req.body;

    if (!tableNumber) {
      return res
        .status(400)
        .json({ success: false, message: 'tableNumber is required' });
    }

    const exists = await Table.findOne({ tableNumber });
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: `Table ${tableNumber} already exists` });
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5174';
    const qrData = `${clientUrl}/menu?table=${tableNumber}`;
    const qrFilename = `qr-table-${tableNumber}.png`;
    const qrFilePath = path.join(uploadsDir, qrFilename);

    // Ensure uploads dir exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate QR code PNG
    await qrcode.toFile(qrFilePath, qrData, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });

    const table = await Table.create({
      tableNumber,
      qrCodeUrl: qrFilename,
      qrCodeData: qrData,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({ success: true, table });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/tables/:id
 * Protected — adminOrManager
 */
const update = async (req, res, next) => {
  try {
    const { tableNumber, isActive } = req.body;
    const updates = {};
    if (tableNumber !== undefined) updates.tableNumber = tableNumber;
    if (isActive !== undefined) updates.isActive = isActive;

    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    res.json({ success: true, table });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/tables/:id
 * Protected — adminOrManager
 */
const remove = async (req, res, next) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    // Delete QR code file
    if (table.qrCodeUrl) {
      const filePath = path.join(uploadsDir, table.qrCodeUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    res.json({ success: true, message: 'Table deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tables/:id/qr
 * Protected — adminOrManager
 * Streams QR PNG as attachment download
 */
const downloadQR = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    if (!table.qrCodeUrl) {
      return res
        .status(404)
        .json({ success: false, message: 'QR code not found for this table' });
    }

    const filePath = path.join(uploadsDir, table.qrCodeUrl);
    if (!fs.existsSync(filePath)) {
      return res
        .status(404)
        .json({ success: false, message: 'QR code file missing on server' });
    }

    res.download(filePath, `qr-table-${table.tableNumber}.png`);
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, create, update, remove, downloadQR, getPublicTables };
