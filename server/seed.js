require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const qrcode = require('qrcode');
const bcrypt = require('bcryptjs');

// Models
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Order = require('./models/Order');
const Table = require('./models/Table');
const Settings = require('./models/Settings');

const uploadsDir = path.join(__dirname, 'uploads');

const seed = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // ── 1. Clear all collections ────────────────────────────────────────────
    console.log('\n🗑️  Clearing all collections...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Table.deleteMany({}),
      Settings.deleteMany({}),
    ]);
    console.log('✅ All collections cleared');

    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // ── 2. Create Users ─────────────────────────────────────────────────────
    console.log('\n👤 Creating users...');
    const adminUser = await User.create({
      name: 'Admin',
      email: 'admin@cafe.com',
      password: 'Admin@1234',
      role: 'admin',
    });
    const managerUser = await User.create({
      name: 'Manager',
      email: 'manager@cafe.com',
      password: 'Manager@1234',
      role: 'manager',
    });
    console.log(`✅ Users created: ${adminUser.email}, ${managerUser.email}`);

    // ── 3. Create Settings ──────────────────────────────────────────────────
    console.log('\n⚙️  Creating settings...');
    await Settings.create({
      cafeName: 'The Breeze Cafe & Lounge',
      address: '42, MG Road, Bengaluru, Karnataka - 560001',
      phone: '+91 98765 43210',
      email: 'hello@brewedbliss.in',
      openingHours: '9:00 AM - 10:00 PM',
      gstPercent: 5,
      serviceChargePercent: 0,
      currency: '₹',
      themeColor: '#F5A623',
      upiId: 'brewedbliss@upi',
      upiName: 'The Breeze Cafe & Lounge',
      isDeliveryEnabled: false,
      deliveryCharge: 0,
      isOnline: true,
    });
    console.log('✅ Settings created');

    // ── 4. Create Categories ────────────────────────────────────────────────
    console.log('\n📂 Creating categories...');
    const categoriesData = [
      { name: 'Beverages', icon: '☕', sortOrder: 0 },
      { name: 'Snacks', icon: '🥪', sortOrder: 1 },
      { name: 'Main Course', icon: '🍽️', sortOrder: 2 },
      { name: 'Desserts', icon: '🍰', sortOrder: 3 },
      { name: 'Juices', icon: '🥤', sortOrder: 4 },
      { name: 'Specials', icon: '⭐', sortOrder: 5 },
    ];
    const categories = await Category.insertMany(categoriesData);
    const catMap = {};
    categories.forEach((c) => {
      catMap[c.name] = c._id;
    });
    console.log(`✅ ${categories.length} categories created`);

    // ── 5. Create Products (3 per category = 18 total) ───────────────────────
    console.log('\n🍔 Creating products...');
    const productsData = [
      // Beverages
      {
        name: 'Classic Cappuccino',
        description: 'Rich espresso topped with creamy steamed milk foam, served hot.',
        price: 180,
        category: catMap['Beverages'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Cold Brew Coffee',
        description: 'Slow-steeped cold brew coffee, smooth and refreshing with low acidity.',
        price: 220,
        category: catMap['Beverages'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'Masala Chai',
        description: 'Traditional Indian spiced tea brewed with ginger, cardamom, and cinnamon.',
        price: 80,
        category: catMap['Beverages'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 2,
      },
      // Snacks
      {
        name: 'Veg Club Sandwich',
        description: 'Toasted triple-decker sandwich loaded with fresh veggies, cheese, and mayo.',
        price: 240,
        category: catMap['Snacks'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Paneer Tikka Wrap',
        description: 'Grilled paneer tikka wrapped in a soft whole-wheat tortilla with mint chutney.',
        price: 280,
        category: catMap['Snacks'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'Crispy French Fries',
        description: 'Golden crispy fries seasoned with sea salt and herbs, served with dipping sauce.',
        price: 150,
        category: catMap['Snacks'],
        isVeg: true,
        badges: [],
        gstPercent: 5,
        sortOrder: 2,
      },
      // Main Course
      {
        name: 'Dal Makhani',
        description: 'Slow-cooked black lentils in rich tomato-butter gravy, best with naan.',
        price: 320,
        category: catMap['Main Course'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Paneer Butter Masala',
        description: 'Soft paneer cubes in a velvety tomato and cashew-based gravy.',
        price: 360,
        category: catMap['Main Course'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'Veg Biryani',
        description: 'Fragrant basmati rice cooked with seasonal vegetables and whole spices.',
        price: 290,
        category: catMap['Main Course'],
        isVeg: true,
        badges: [],
        gstPercent: 5,
        sortOrder: 2,
      },
      // Desserts
      {
        name: 'Belgian Chocolate Brownie',
        description: 'Fudgy warm brownie made with premium Belgian chocolate, served with vanilla ice cream.',
        price: 220,
        category: catMap['Desserts'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Gulab Jamun',
        description: 'Soft milk-solid dumplings soaked in rose-flavored sugar syrup, served warm.',
        price: 130,
        category: catMap['Desserts'],
        isVeg: true,
        badges: [],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'New York Cheesecake',
        description: 'Classic dense and creamy cheesecake on a buttery graham cracker crust.',
        price: 260,
        category: catMap['Desserts'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 2,
      },
      // Juices
      {
        name: 'Fresh Watermelon Juice',
        description: 'Chilled freshly squeezed watermelon juice with a hint of lemon and mint.',
        price: 120,
        category: catMap['Juices'],
        isVeg: true,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Mango Lassi',
        description: 'Thick and creamy mango blended with yogurt and a touch of cardamom.',
        price: 160,
        category: catMap['Juices'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'Green Detox Juice',
        description: 'Spinach, cucumber, green apple, celery, and ginger blended fresh.',
        price: 180,
        category: catMap['Juices'],
        isVeg: true,
        badges: [],
        gstPercent: 5,
        sortOrder: 2,
      },
      // Specials
      {
        name: 'Breeze Signature Bowl',
        description: 'Chef\'s quinoa bowl with roasted veggies, avocado, feta, and tahini dressing.',
        price: 420,
        category: catMap['Specials'],
        isVeg: true,
        badges: ['chefs_special', 'bestseller'],
        gstPercent: 5,
        sortOrder: 0,
      },
      {
        name: 'Truffle Mushroom Pasta',
        description: 'Al dente fettuccine tossed with wild mushrooms, truffle oil, and parmesan.',
        price: 480,
        category: catMap['Specials'],
        isVeg: true,
        badges: ['chefs_special'],
        gstPercent: 5,
        sortOrder: 1,
      },
      {
        name: 'Sunrise Breakfast Platter',
        description: 'Eggs your way, sourdough toast, grilled tomato, sautéed mushrooms, and fresh juice.',
        price: 380,
        category: catMap['Specials'],
        isVeg: false,
        badges: ['bestseller'],
        gstPercent: 5,
        sortOrder: 2,
      },
    ];

    const products = await Product.insertMany(productsData);
    console.log(`✅ ${products.length} products created`);

    // ── 6. Create Tables with QR Codes ─────────────────────────────────────
    console.log('\n🪑 Creating tables and generating QR codes...');
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5174';
    const tablesData = [];

    for (let i = 1; i <= 5; i++) {
      const qrData = `${clientUrl}/menu?table=${i}`;
      const qrFilename = `qr-table-${i}.png`;
      const qrFilePath = path.join(uploadsDir, qrFilename);

      await qrcode.toFile(qrFilePath, qrData, {
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#FFFFFF' },
      });

      tablesData.push({
        tableNumber: i,
        qrCodeUrl: qrFilename,
        qrCodeData: qrData,
        isActive: true,
      });
    }

    const tables = await Table.insertMany(tablesData);
    console.log(`✅ ${tables.length} tables created with QR codes`);

    // ── 7. Create Sample Orders ─────────────────────────────────────────────
    console.log('\n📋 Creating sample orders...');

    const p = products;

    const sampleOrders = [
      {
        tableNumber: 1,
        tableId: tables[0]._id,
        items: [
          { productId: p[0]._id, name: p[0].name, price: p[0].price, quantity: 2, isVeg: true },
          { productId: p[3]._id, name: p[3].name, price: p[3].price, quantity: 1, isVeg: true },
        ],
        status: 'served',
        paymentMethod: 'upi',
        isPaid: true,
      },
      {
        tableNumber: 2,
        tableId: tables[1]._id,
        items: [
          { productId: p[6]._id, name: p[6].name, price: p[6].price, quantity: 1, isVeg: true },
          { productId: p[7]._id, name: p[7].name, price: p[7].price, quantity: 1, isVeg: true },
          { productId: p[2]._id, name: p[2].name, price: p[2].price, quantity: 2, isVeg: true },
        ],
        status: 'preparing',
        paymentMethod: 'cash',
        isPaid: false,
      },
      {
        tableNumber: 3,
        tableId: tables[2]._id,
        items: [
          { productId: p[15]._id, name: p[15].name, price: p[15].price, quantity: 1, isVeg: true },
          { productId: p[12]._id, name: p[12].name, price: p[12].price, quantity: 2, isVeg: true },
          { productId: p[9]._id, name: p[9].name, price: p[9].price, quantity: 1, isVeg: true },
        ],
        status: 'ready',
        paymentMethod: 'card',
        isPaid: false,
      },
      {
        tableNumber: 4,
        tableId: tables[3]._id,
        items: [
          { productId: p[5]._id, name: p[5].name, price: p[5].price, quantity: 2, isVeg: true },
          { productId: p[1]._id, name: p[1].name, price: p[1].price, quantity: 1, isVeg: true },
        ],
        status: 'received',
        paymentMethod: 'cash',
        isPaid: false,
        notes: 'Extra ketchup please',
      },
      {
        tableNumber: 5,
        tableId: tables[4]._id,
        items: [
          { productId: p[16]._id, name: p[16].name, price: p[16].price, quantity: 1, isVeg: true },
          { productId: p[10]._id, name: p[10].name, price: p[10].price, quantity: 2, isVeg: true },
          { productId: p[13]._id, name: p[13].name, price: p[13].price, quantity: 1, isVeg: true },
        ],
        status: 'served',
        paymentMethod: 'upi',
        isPaid: true,
      },
    ];

    // Calculate totals for each order
    const settings = await Settings.getSingleton();
    const gstPercent = settings.gstPercent || 5;
    const serviceChargePercent = settings.serviceChargePercent || 0;

    const ordersToInsert = sampleOrders.map((order) => {
      const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const gst = parseFloat(((subtotal * gstPercent) / 100).toFixed(2));
      const serviceCharge = parseFloat(((subtotal * serviceChargePercent) / 100).toFixed(2));
      const total = parseFloat((subtotal + gst + serviceCharge).toFixed(2));
      return { ...order, subtotal, gst, serviceCharge, total };
    });

    await Order.insertMany(ordersToInsert);
    console.log(`✅ ${ordersToInsert.length} sample orders created`);

    // ── Summary ─────────────────────────────────────────────────────────────
    console.log('\n🎉 ─── SEED COMPLETE ───────────────────────────────────');
    console.log('   Admin:   admin@cafe.com     / Admin@1234');
    console.log('   Manager: manager@cafe.com   / Manager@1234');
    console.log(`   Categories: ${categories.length}`);
    console.log(`   Products:   ${products.length}`);
    console.log(`   Tables:     ${tables.length}`);
    console.log(`   Orders:     ${ordersToInsert.length}`);
    console.log('────────────────────────────────────────────────────────\n');

    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB. Bye!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seed();
