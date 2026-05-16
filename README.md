# LUXE Atelier — Full-Stack E-Commerce Application

A jaw-dropping luxury e-commerce platform built with **React**, **Node.js/Express**, and **MongoDB**.

---

## 🗂 Project Structure

```
luxe-store/
├── public/
│   └── index.html
├── src/
│   ├── index.js          # React entry point
│   ├── App.js            # Full frontend (all pages & components)
│   └── api.js            # API service layer
├── server/
│   ├── index.js          # Express server entry point
│   ├── seed.js           # Database seeder script
│   ├── middleware/
│   │   └── auth.js       # JWT protect + restrictTo middleware
│   ├── models/
│   │   ├── User.js       # Mongoose User model (bcrypt hashed passwords)
│   │   ├── Product.js    # Mongoose Product model (with reviews)
│   │   └── Order.js      # Mongoose Order model (auto order number)
│   └── routes/
│       ├── auth.js       # POST /login, /register, GET /me
│       ├── products.js   # Full CRUD + reviews
│       ├── orders.js     # Place, list, status update, admin stats
│       └── users.js      # Admin user management
├── .env.example          # Environment variables template
├── .gitignore
└── package.json
```

---

## ✨ Features

### Frontend (React)
- **Shop page** — Product catalog with search, category filter, sort
- **Cart** — Add/remove/qty update, cart badge, order summary
- **Checkout** — Authenticated order placement with stock validation
- **Orders page** — Order history with status badges
- **Admin panel** — Dashboard stats, product CRUD, order management, user list
- **Login** — JWT-based auth, session persistence via localStorage
- **Luxury UI** — Cormorant Garamond + Jost fonts, gold/obsidian palette, silky transitions

### Backend (Node.js + Express)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | Public | Register new user |
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/auth/me | User | Get current user |
| GET | /api/products | Public | List with filter/sort/search/pagination |
| GET | /api/products/:id | Public | Single product |
| POST | /api/products | Admin | Create product |
| PUT | /api/products/:id | Admin | Update product |
| DELETE | /api/products/:id | Admin | Soft-delete product |
| POST | /api/products/:id/reviews | User | Add review |
| POST | /api/orders | User | Place order (validates stock) |
| GET | /api/orders/my | User | My orders |
| GET | /api/orders | Admin | All orders |
| PATCH | /api/orders/:id/status | Admin | Update status |
| GET | /api/orders/admin/stats | Admin | Dashboard statistics |
| GET | /api/users | Admin | List all users |
| PUT | /api/users/:id | Admin | Update user role |

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
cd luxe-store
npm install
```

### 2. Set Up Environment

```bash
cp .env.example .env
# Edit .env and set your MONGO_URI and JWT_SECRET
```

### 3. Start MongoDB

```bash
# Option A: Local MongoDB
mongod

# Option B: MongoDB Atlas — just set MONGO_URI in .env
```

### 4. Seed the Database

```bash
node server/seed.js
```

This creates:
- **Admin**: admin@luxe.com / admin123
- **User**: jane@luxe.com / jane123
- **8 luxury products**

### 5. Run (Development)

```bash
# Terminal 1 — Backend API (port 5000)
npm run server

# Terminal 2 — React frontend (port 3000)
npm start
```

Or run both together:

```bash
npm run dev
```

Open **http://localhost:3000**

---

## 🏗 Production Build

```bash
npm run build
NODE_ENV=production npm run server
```

The Express server will serve the React build at port 5000.

---

## 🔑 Role-Based Access

| Feature | Guest | User | Admin |
|---------|-------|------|-------|
| Browse catalog | ✅ | ✅ | ✅ |
| Add to cart | ✅ | ✅ | ✅ |
| Checkout | ❌ | ✅ | ✅ |
| View own orders | ❌ | ✅ | ✅ |
| Admin panel | ❌ | ❌ | ✅ |
| Manage products | ❌ | ❌ | ✅ |
| Manage all orders | ❌ | ❌ | ✅ |
| View all users | ❌ | ❌ | ✅ |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, CSS-in-JS |
| Backend | Node.js, Express 4 |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Fonts | Cormorant Garamond, Jost (Google Fonts) |

---

## 💡 Offline / Demo Mode

The frontend includes a full mock dataset so the UI works even without a running backend. When the API is unavailable, products fall back to mock data and login uses demo credentials baked in.
