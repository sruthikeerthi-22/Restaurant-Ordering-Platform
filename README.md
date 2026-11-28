# CraveCraft — Multi-Restaurant Food Ordering Platform

A full-stack, production-style Multi-Restaurant Food Ordering Platform inspired by modern delivery apps like Swiggy and Zomato. Built with **React.js (Vite)**, **Tailwind CSS**, **Python Flask REST API**, **SQLite**, **JWT Authentication**, **Recharts**, **Lucide React**, and **Axios**.

---

## Features by User Role

### 1. Customer Experience
- **Modern Storefront**: Delivery location selector (manual entry + presets), search bar across restaurants & dishes, promotional hero, cuisine category cards, featured kitchens, and popular food items.
- **Discovery & Filtering**: Search restaurants or dishes, filter by cuisine, price tier (`$`, `$$`, `$$$`), minimum rating (`4.0+`, `4.5+`), open-now status, and vegetarian options, plus sorting by rating, delivery time, or price.
- **Restaurant & Menu View**: Restaurant banner, delivery estimates, fees, menu category tabs, in-menu search, veg-only filter, item availability badges, and customer reviews.
- **Cart & Checkout**: Single-restaurant cart enforcement (with replacement confirmation modal), live subtotal, delivery fee, 8% tax calculation, saved/new delivery address selection, and **Cash on Delivery** or **Demo Online Payment**.
- **Order Tracking & Reviews**: 6-step visual order progress tracker (`Pending` → `Confirmed` → `Preparing` → `Ready for Pickup` → `Out for Delivery` → `Delivered`), pending order cancellation, and post-delivery star rating & review submission.
- **Profile & Address Book**: Manage personal profile, password, and saved delivery addresses.

### 2. Restaurant Owner Studio (`/owner`)
- **Restaurant Onboarding & Profile**: Register a restaurant (submitted for Admin approval) and manage kitchen details, open/closed availability, delivery fees, and cover images.
- **Menu & Category Management**: Add, edit, and delete food categories and dishes, toggle item availability (`Available` / `Sold Out`), and upload food images directly to the backend.
- **Incoming Order Fulfillment**: Filter incoming orders and progress them through validated status transitions (`Pending` → `Confirmed` / `Cancelled` → `Preparing` → `Ready for Pickup` → `Out for Delivery` → `Delivered`).
- **Sales Analytics**: Live KPIs (Total Orders, Pending Orders, Completed Orders, Total Sales), 7-day Recharts sales trend chart, top-selling dishes, and kitchen activity feed.

### 3. Platform Admin Console (`/admin`, `/admin/login`)
- **Platform Analytics**: Live KPIs (Total Users, Total Restaurants, Pending Approvals, Total Orders, Total Revenue), 7-day revenue trend & top restaurants Recharts charts.
- **Restaurant Approvals & Management**: Approve or reject pending restaurant registrations, activate/deactivate restaurants, and toggle featured listings.
- **User Management**: Search and filter customers/owners/admins and activate or deactivate user accounts.
- **Order Oversight & Audit Log**: View and manage all platform orders and inspect the live platform activity trail.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend**: Python Flask, Flask-SQLAlchemy, Flask-CORS, PyJWT, Werkzeug password hashing
- **Database**: SQLite (`database/food_platform.db` with foreign keys enabled via `PRAGMA foreign_keys=ON` and documented in `database/schema.sql`)

---

## Project Structure

```text
Restaurant-Ordering-Platform/
├── backend/
│   ├── app.py                # Flask app factory & upload serving
│   ├── config.py             # SQLite, JWT & upload configuration
│   ├── extensions.py         # SQLAlchemy + SQLite PRAGMA setup
│   ├── seed.py               # Database initializer & realistic demo data seeder
│   ├── models/               # SQLAlchemy models (11 relational tables)
│   ├── routes/               # Auth, Public Restaurants, Customer, Orders, Owner, Admin
│   ├── utils/                # JWT RBAC decorators, validators, activity logger
│   ├── tests/                # Pytest API integration tests
│   └── uploads/              # Uploaded restaurant & dish images
├── database/
│   ├── schema.sql            # Full SQLite relational DDL schema
│   └── food_platform.db      # Local SQLite database file
├── frontend/
│   ├── public/images/        # Local food & cuisine photography + SVG assets
│   ├── src/
│   │   ├── components/       # Navbar, Footer, RestaurantCard, Modals, Route Guards
│   │   ├── context/          # AuthContext, CartContext, LocationContext, ToastContext
│   │   ├── pages/            # Customer, Owner, and Admin pages
│   │   └── services/api.js   # Axios client & endpoint wrappers
│   ├── package.json
│   └── vite.config.js        # Proxies /api requests to Flask (http://127.0.0.1:5001)
├── requirements.txt
└── README.md
```

---

## Installation & Setup (Windows PowerShell)

### 1. Clone / Open the Project Directory
```powershell
cd "C:\Users\sruthi keerthi.s\OneDrive\Desktop\Restaurant-Ordering-Platform"
```

### 2. Backend Setup (Python Virtual Environment)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 3. Initialize & Seed the SQLite Database
```powershell
python -m backend.seed
```
This creates `database/food_platform.db` with 10 restaurants (9 approved, 1 pending admin approval), 50+ dishes, sample customers, restaurant owners, 1 platform admin, sample orders across the past 7 days, reviews, and activity logs.

### 4. Frontend Setup
```powershell
cd frontend
npm install
cd ..
```

---

## Running the Application

Open **two** PowerShell terminals in the project root:

**Terminal 1 — Start Flask Backend (`http://127.0.0.1:5001`)**
```powershell
.\.venv\Scripts\Activate.ps1
python -m backend.app
```

**Terminal 2 — Start React Vite Frontend (`http://localhost:5173`)**
```powershell
cd frontend
npm run dev
```

Visit **`http://localhost:5173`** in your browser!

---

## Demo Login Credentials

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Platform Admin** | `admin@cravecraft.com` | `Admin@123` | Login at `/admin/login` or `/login` |
| **Customer (Maya)** | `maya@cravecraft.com` | `Customer@123` | Has saved addresses, active & delivered orders |
| **Customer (Alex)** | `alex@cravecraft.com` | `Customer@123` | Has saved address & sample orders |
| **Customer (Priya)** | `priya@cravecraft.com` | `Customer@123` | Has saved address & sample orders |
| **Owner (Saffron & Copper)** | `owner1@cravecraft.com` | `Owner@123` | Approved North Indian restaurant |
| **Owner (Napoli Woodfire)** | `owner2@cravecraft.com` | `Owner@123` | Approved Italian restaurant |
| **Owner (Pending Kitchen)** | `owner10@cravecraft.com` | `Owner@123` | `Spice Route Tandoor` (Pending Admin approval) |

*(Owners `owner1@cravecraft.com` through `owner10@cravecraft.com` all use password `Owner@123`.)*

---

## Running Automated Tests

```powershell
.\.venv\Scripts\python.exe -m pytest backend/tests/test_api.py -v
```

---

## API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Public Discovery**: `GET /api/categories`, `GET /api/platform/highlights`, `GET /api/restaurants`, `GET /api/restaurants/:id`, `GET /api/popular-items`
- **Customer**: `GET/POST /api/customer/addresses`, `PUT/DELETE /api/customer/addresses/:id`, `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`, `POST /api/orders/:id/review`
- **Owner (RBAC: `owner`)**: `GET/POST/PUT /api/owner/restaurant`, `GET /api/owner/dashboard`, `GET/POST/PUT/DELETE /api/owner/food-categories`, `GET/POST/PUT/DELETE /api/owner/menu`, `PATCH /api/owner/menu/:id/availability`, `POST /api/owner/upload-image`, `GET /api/owner/orders`, `PATCH /api/owner/orders/:id/status`
- **Admin (RBAC: `admin`)**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/toggle-active`, `GET /api/admin/restaurants`, `PATCH /api/admin/restaurants/:id/approval`, `PATCH /api/admin/restaurants/:id/toggle-active`, `PATCH /api/admin/restaurants/:id/toggle-featured`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`, `GET /api/admin/activity`

---

## Local Demo Limitations

- **Online Payment Integration**: Because live payment gateways (e.g., Stripe/Razorpay) require external merchant accounts and paid API credentials, **Demo Online Payment** provides a local simulated authorization flow generating a `DEMO-TXN-*` reference. Real card numbers, CVVs, and expiry dates are **never collected or stored** in the database.
