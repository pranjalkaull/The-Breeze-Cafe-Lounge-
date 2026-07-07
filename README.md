# The Breeze Cafe & Lounge — QR Menu & Order Management System

A modern, full-stack (MERN) digital menu and order management system designed for **The Breeze Cafe & Lounge**. Customers can scan a table-specific QR code, browse the interactive menu, place orders, and pay directly. Admins and managers get a real-time dashboard to manage orders, customize categories, update menu items, track analytics, and generate QR codes for tables.

---

## 🚀 Features

### 🧑‍🍳 Customer Experience (`/menu`)
- **Table-Specific QR Ordering**: Automatic table tracking via URL queries (e.g. `?table=3`).
- **Interactive Menu**: Grouped categories, search/filters, and vegetarian/non-vegetarian toggles.
- **Cart Management**: Real-time pricing, item customizers, and instant cart reviews.
- **Order Status Tracking**: Live updates on order acceptance, preparation, and serving states.

### 🛡️ Admin & Manager Dashboard (`/admin`)
- **Dashboard Overview**: Real-time sales charts, pending order counts, active table status, and quick metrics.
- **Order Pipeline**: Stage-by-stage pipeline to Accept, Prepare, Serve, and Complete/Archive orders.
- **Menu & Category Management**: Dynamic CRUD for food items (names, images, prices, availability) and categories (icons, order sorting).
- **Table & QR Code Manager**: Add tables and instantly download high-quality custom QR codes printed for tables.
- **System Settings**: Live configuration of Cafe Name, Address, Contact, GST %, Service Charges, UPI Payment ID, and Theme Colors.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (v18), Vite, React Router (v6), Context API (Auth, Cart, Toast), Vanilla CSS |
| **Backend** | Node.js, Express.js, JWT, BcryptJS, Multer (image uploads), QRCode |
| **Database** | MongoDB, Mongoose ODM |

---

## 📁 Project Structure

```text
cafe-menu-system/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # UI elements (AdminLayout, Modal, Toast, ProtectedRoute)
│   │   ├── context/        # React Contexts (AuthContext, CartContext, ToastContext)
│   │   ├── pages/
│   │   │   ├── admin/      # Admin Pages (Dashboard, Menu, Categories, Orders, Settings, Tables)
│   │   │   └── customer/   # Customer Pages (CustomerMenu, Cart, OrderStatus)
│   │   ├── App.jsx         # App Routing
│   │   ├── api.js          # API Integration helper (Axios)
│   │   └── index.css       # Core Design System & Styling
│   └── index.html          # HTML Entrypoint
│
└── server/                 # Express Backend
    ├── config/             # DB Connection Config
    ├── controllers/        # Route Handlers (Auth, Products, Orders, Settings, Tables)
    ├── middleware/         # Auth & Image upload handlers
    ├── models/             # Mongoose Schemas (User, Product, Category, Order, Settings, Table)
    ├── routes/             # REST Endpoints
    ├── seed.js             # Initial Database Seeder
    └── server.js           # Server Entrypoint
```

---

## ⚙️ Getting Started

### 📋 Prerequisites
- **Node.js** (v16 or higher)
- **MongoDB** (running locally or a remote MongoDB Atlas URI)

### 🔧 Installation & Setup

1. **Clone the repository** (if not already local):
   ```bash
   git clone git@github.com:pranjalkaull/The-Breeze-Cafe-Lounge-.git
   cd The-Breeze-Cafe-Lounge-
   ```

2. **Backend Setup**:
   Create a `.env` file in the `server` directory:
   ```env
   PORT=5002
   MONGODB_URI=mongodb://localhost:27017/cafe-menu
   JWT_SECRET=your_jwt_secret_key
   NODE_ENV=development
   CLIENT_URL=http://localhost:5174
   ```
   Install dependencies:
   ```bash
   cd server
   npm install
   ```

3. **Database Seeding** (Sets up default Admin, Manager, Categories, and Products):
   ```bash
   npm run seed # or node seed.js
   ```
   *Default Accounts Created:*
   - **Admin**: `admin@cafe.com` / `Admin@1234`
   - **Manager**: `manager@cafe.com` / `Manager@1234`

4. **Frontend Setup**:
   Install dependencies:
   ```bash
   cd ../client
   npm install
   ```

---

## 🏃 Running the Application

### 1. Start Backend Server
```bash
cd server
npm run dev
```
Runs at: **http://localhost:5002**

### 2. Start Frontend Dev Client
```bash
cd client
npm run dev
```
Runs at: **http://localhost:5174**

---

## 📋 REST APIs (Backend)

| Endpoint | Method | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | POST | Authenticate Admin/Manager | No |
| `/api/products` | GET/POST | Fetch/Create menu products | POST only |
| `/api/categories` | GET/POST | Fetch/Create product categories | POST only |
| `/api/orders` | POST | Customer order submission | No |
| `/api/orders/admin` | GET | Admin real-time orders list | Yes |
| `/api/tables` | GET/POST | Get/Generate Tables & QR Codes | POST only |
| `/api/settings` | GET/PUT | Manage Cafe settings & themes | PUT only |

---

## 🛡️ License

This project is configured and designed specifically for **The Breeze Cafe & Lounge**. Unauthorized distribution or commercial reuse is subject to local copyright guidelines.
