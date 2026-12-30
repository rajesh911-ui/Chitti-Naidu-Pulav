# Chitti Naidu Pulav  Full-Stack Restaurant Ordering & Control System

A full-stack Andhra restaurant ordering web application and role-based operations control portal built with **React + TypeScript + Vite + Tailwind CSS** on the frontend and **Python + SQLite** on the backend.

---

## Architecture Overview

```
├── index.html                  # Vite entry point (with iconic favicon & og:image)
├── server.py                   # Python HTTP server + REST API + SQLite database
├── package.json                # React, Vite, TypeScript, Tailwind dependencies
├── components.json             # shadcn/ui & @reactbits-starter registry config
├── images/                     # Brand logo & food photography
└── src/
    ├── App.tsx                 # Routes (/ , /menu , /login , /admin) + FrameBorder
    ├── context/AppContext.tsx  # Global Cart, Customer Auth, Theme & Menu state
    ├── components/
    │   ├── Layout.tsx          # Customer header, mobile nav & footer
    │   └── FrameBorder.tsx     # WebGL animated glowing border background
    └── pages/
        ├── OverviewPage.tsx    # Restaurant landing page, categories, gallery, reviews
        ├── MenuPage.tsx        # Interactive Menu, Cart, Promo Codes, Order History & Ratings
        ├── LoginPage.tsx       # Passwordless Mobile OTP Sign-In
        └── AdminPage.tsx       # Standalone "Chitti Naidu Pulav Control" portal
```

---

## Frontend Explanation

### 1. Customer Website (`/`, `/menu`, `/login`)
- **Overview (`OverviewPage.tsx`)**: Editorial hero section, key restaurant highlights, category menu cards, dish gallery, customer reviews breakdown, and **Order Online Now** flow (redirects to `/login` if not registered, or goes straight to `/menu` if signed in).
- **Interactive Menu, Cart & Order History (`MenuPage.tsx`)**:
  - Live search, **Veg Only** toggle, and category filter tabs (`Signature Pulaos`, `Pot & Dum Biryani`, `Main Course`, `Snacks & Fries`, `Desserts & Drinks`, `Family Party Combo`).
  - Automatic **Sold Out** badge when marked unavailable by staff.
  - Sticky Cart with **Delivery** / **Dine-in** modes, Outlet selector, Payment method (`UPI`, `Card`, `COD`), Promo Code application (`ANDHRA15`, `PULAV50`), 5% GST, and free delivery over ₹599.
  - **Order History** tab with summary stats, status filters, **One-Click Reorder**, live status updates, and **Star Rating & Review** submission for delivered orders.
- **OTP Sign In (`LoginPage.tsx`)**: 10-digit mobile number input + 4-digit SMS OTP verification with resend countdown and persistent session token.
- **Animated Background (`FrameBorder.tsx`)**: Full-screen WebGL shader background with `#ffdd00` base, `#ff9600` / `#ffb600` edge glow, organic noise flow, and interactive pointer glow.

### 2. Chitti Naidu Pulav Control (`/admin`)
A completely separate operations portal (not linked from the customer navigation) with role-based login and dedicated screens:

| Role | Demo Credentials | Screens Included |
| :--- | :--- | :--- |
| **Owner / Super Admin** | `owner` / `admin123` | Dashboard, All Orders (filter by branch/date/status), Menu Management (CRUD + Sold Out), Branch Management, Staff Management, Offers & Combos, Reports (Sales, Item-wise, Branch-wise, Payment-wise), Settings (Tax, Delivery, FSSAI, Notifications), Activity Log |
| **Branch Manager** | `manager1` / `manager123` | My Branch Dashboard, Branch Orders & Status Updates, Menu Availability (Sold Out), My Staff, Branch Reports (Today / Week), Customer Feedback |
| **Counter / Order Staff** | `counter_vja` / `counter123` | Create New Order (Walk-in / Phone POS), Incoming Online Orders, Print Kitchen Ticket (KOT), Print Customer Bill, Mark Payment Received |
| **Delivery Coordinator** | `delivery1` / `delivery123` | Ready for Delivery Orders, Assign Delivery Boy, Update Delivery Status, Delivery History |

---

## Backend Explanation (`server.py` + SQLite)

The backend runs on Python's `ThreadingHTTPServer` with a persistent SQLite database (`data/chitti_naidu.db`) and serves both the built React app (`dist/`) and the REST API:

### Public & Customer Endpoints
- `GET /api/menu` — Menu items with `category`, `veg`, `q` filters and `soldOut` status
- `GET /api/branches` — Active outlets
- `GET /api/offers` — Active promo codes
- `POST /api/auth/send-otp` & `POST /api/auth/verify-otp` — OTP generation & session token issuance
- `GET /api/orders` & `POST /api/orders` — Order history and server-validated checkout (verifies prices, promo codes, GST, and delivery fees)
- `POST /api/feedback` — Submit customer rating & review

### Staff & Control Endpoints (Protected by `X-Staff-Token`)
- `POST /api/staff/login`, `GET /api/staff/me`, `POST /api/staff/logout`
- `GET /api/admin/dashboard`, `GET /api/admin/orders`, `GET /api/admin/reports`
- `POST/PUT/DELETE /api/admin/menu`, `PATCH /api/admin/menu/<id>/availability`
- `GET/POST/PUT /api/admin/branches`
- `GET/POST/PUT /api/admin/staff`
- `GET/POST/PUT/DELETE /api/admin/offers`
- `GET/PUT /api/admin/settings`, `GET /api/admin/activity`, `GET /api/admin/feedback`
- `PATCH /api/orders/<id>/status`, `PATCH /api/orders/<id>/payment`, `PATCH /api/orders/<id>/assign-delivery`

---

## Local Setup & Running

```bash
# 1. Install frontend dependencies & build production bundle
npm install
npm run build

# 2. Start Python + SQLite server (serves frontend + API on port 8080)
python server.py
```

Open in browser:
- **Customer Website:** `http://localhost:8080/`
- **Chitti Naidu Pulav Control:** `http://localhost:8080/admin`

### GitHub Pages

The Pages workflow builds with the `/Chitti-Naidu-Pulav/` base path and publishes the app shell as `404.html`. This keeps navigation and direct links such as `/Chitti-Naidu-Pulav/menu` working under the repository's project URL. Its demo login accepts OTP `1234` without sending SMS; this client-only mode is not real authentication. The menu displays all 28 sample dishes when the API is unavailable, but orders cannot be submitted without a hosted backend.
