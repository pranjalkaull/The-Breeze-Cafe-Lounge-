const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountedPrice: {
      type: Number,
      min: 0,
    },
    discountStartTime: {
      type: Date,
    },
    discountEndTime: {
      type: Date,
    },
    image: {
      type: String, // filename stored in uploads/
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    badges: {
      type: [String],
      enum: ['bestseller', 'chefs_special'],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    gstPercent: {
      type: Number,
      default: 5,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: returns discountedPrice if within discount window, else price
productSchema.virtual('currentPrice').get(function () {
  const now = new Date();
  if (
    this.discountedPrice != null &&
    this.discountStartTime &&
    this.discountEndTime &&
    now >= this.discountStartTime &&
    now <= this.discountEndTime
  ) {
    return this.discountedPrice;
  }
  return this.price;
});

module.exports = mongoose.model('Product', productSchema);
