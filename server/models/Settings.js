const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    cafeName: {
      type: String,
      default: 'The Breeze Cafe & Lounge',
    },
    logo: {
      type: String, // filename in uploads/
    },
    address: {
      type: String,
    },
    phone: {
      type: String,
    },
    email: {
      type: String,
    },
    openingHours: {
      type: String,
      default: '9:00 AM - 10:00 PM',
    },
    gstPercent: {
      type: Number,
      default: 5,
    },
    serviceChargePercent: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: '₹',
    },
    themeColor: {
      type: String,
      default: '#F5A623',
    },
    upiId: {
      type: String,
    },
    upiName: {
      type: String,
    },
    razorpayKeyId: {
      type: String,
    },
    isDeliveryEnabled: {
      type: Boolean,
      default: false,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
    },
    isOnline: {
      type: Boolean,
      default: true, // café open/closed toggle
    },
  },
  { timestamps: true }
);

// Singleton: enforce only one Settings document
settingsSchema.statics.getSingleton = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
