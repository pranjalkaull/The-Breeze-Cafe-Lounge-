const path = require('path');
const fs = require('fs');
const Settings = require('../models/Settings');

const uploadsDir = path.join(__dirname, '..', 'uploads');

/**
 * GET /api/settings
 * Public — return café settings
 */
const getSettings = async (req, res, next) => {
  try {
    const settings = await Settings.getSingleton();
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/settings
 * Protected — adminOnly
 * Multipart/form-data (logo optional)
 */
const updateSettings = async (req, res, next) => {
  try {
    const updates = { ...req.body };

    // Parse numeric fields
    if (updates.gstPercent !== undefined) updates.gstPercent = Number(updates.gstPercent);
    if (updates.serviceChargePercent !== undefined)
      updates.serviceChargePercent = Number(updates.serviceChargePercent);
    if (updates.deliveryCharge !== undefined)
      updates.deliveryCharge = Number(updates.deliveryCharge);

    // Parse boolean fields
    if (updates.isDeliveryEnabled !== undefined)
      updates.isDeliveryEnabled =
        updates.isDeliveryEnabled === 'true' || updates.isDeliveryEnabled === true;
    if (updates.isOnline !== undefined)
      updates.isOnline = updates.isOnline === 'true' || updates.isOnline === true;

    // Handle logo upload
    if (req.file) {
      // Delete old logo if exists
      const current = await Settings.getSingleton();
      if (current.logo) {
        const oldPath = path.join(uploadsDir, current.logo);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updates.logo = req.file.filename;
    }

    // Upsert: find the singleton and update it
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(updates);
    } else {
      Object.assign(settings, updates);
      await settings.save();
    }

    res.json({ success: true, settings });
  } catch (err) {
    if (req.file) {
      const filePath = path.join(uploadsDir, req.file.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    next(err);
  }
};

module.exports = { getSettings, updateSettings };
