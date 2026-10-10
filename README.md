# 🚀 Nearby — Hyperlocal City Logistics & Express Courier

[![Nearby CI/CD Pipeline](https://img.shields.io/badge/CI%2FCD-Passing-emerald?style=for-the-badge&logo=githubactions)](.github/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?style=for-the-badge&logo=nodedotjs)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.x_(JSX)-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Mongoose_Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)
[![Socket.IO](https://img.shields.io/badge/Real--Time-Socket.IO-010101?style=for-the-badge&logo=socketdotio)](https://socket.io)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

> A modern, production-hardened, real-time hyperlocal logistics platform connecting **Customers**, **Delivery Riders**, **Neighborhood Merchants**, and **Platform Dispatch Operations** with sub-second WebSocket telemetry, dynamic geofenced zones, and cryptographic security.

---

## 📑 Table of Contents
1. [Architecture Overview](#-architecture-overview)
2. [Key Capabilities & Personas](#-key-capabilities--personas)
3. [Technology Stack](#-technology-stack)
4. [Security Architecture](#-security-architecture)
5. [Directory Structure](#-directory-structure)
6. [Getting Started (Local Development)](#-getting-started-local-development)
7. [Environment Variables Dictionary](#-environment-variables-dictionary)
8. [Testing & Quality Assurance](#-testing--quality-assurance)
9. [Operational Reports & Excel Export](#-operational-reports--excel-export)
10. [Production Deployment (Render & Vercel)](#-production-deployment-render--vercel)

---

## 🏛️ Architecture Overview

The Nearby platform operates on a decoupled client-server architecture with real-time bidirectional WebSocket rooms and spatial MongoDB 2dsphere indexing:

```mermaid
graph TD
    subgraph Frontend Client ["Frontend Client (React + Vite SPA)"]
        UI[Tailwind UI & Context Providers]
        Map[Leaflet Live Radar]
        SocketClient[Socket.IO Client]
        Lang[i18n English / தமிழ்]
    end

    subgraph API Gateway ["Backend API & Sockets (Node.js + Express)"]
        Sec[Helmet / CORS / Sanitizer / RateLimit]
        Auth[JWT + Google OAuth + Role Guard]
        Router[REST Express Routes]
        SocketServer[Authenticated Socket.IO Rooms]
        Reports[ExcelJS Aggregation Engine]
    end

    subgraph Data Layer ["Storage & Cloud Infrastructure"]
        DB[(MongoDB Atlas - GeoJSON 2dsphere)]
        Uploads[Local Secure Storage / Cloudinary]
        Gateway[Razorpay Digital Payments]
    end

    UI --> Sec
    Map <--> SocketServer
    SocketClient <--> SocketServer
    Sec --> Auth --> Router
    Router --> DB
    Router --> Uploads
    Router --> Gateway
    Router --> Reports
```

---

## 👥 Key Capabilities & Personas

### 🛍️ Customer Experience
- **Neighborhood Discovery & Browse:** Search and order from verified local stores across categories (groceries, pharmacies, bakeries, electronics) with live cart management.
- **Custom Courier & Errand Dispatch:** Book point-to-point courier pick-and-drops with weight selection, stealth mode, and priority rush service.
- **Bilingual Interface:** Instant seamless toggle between **English** and **தமிழ் (Tamil)** across all customer screens.
- **Saved Address Book:** Manage frequent delivery locations (Home, Work, Other) with instant autofill at checkout.
- **Public Shareable Tracking:** Generate private, non-authenticated tracking links (`/track/:token`) for recipients with masked courier contact details.
- **Razorpay Digital Checkout:** Seamless online payment gateway with automatic fallback to Cash on Delivery (COD).

### 🏍️ Delivery Partner (Rider Command Center)
- **Duty State Toggle:** Switch instantly between Online and Offline duty states.
- **Proximity Radar Feed:** Query unassigned orders filtered by the rider's live GPS radius (Haversine geospatial calculations).
- **Turn-by-Turn Telemetry:** Stream live GPS telemetry over authenticated WebSocket rooms (`order:{orderId}`).
- **Mandatory 6-Digit Delivery OTP:** Secure package handover requiring the recipient's secret OTP code.
- **COD Remittance Ledger:** Transparent cash-in-hand accounting with UPI UTR submission for platform reconciliation.

### 🏬 Neighborhood Merchant (Store Portal)
- **Store Operations:** Real-time store open/close toggle and dynamic prep-time adjustments (5 to 60 minutes).
- **Catalog Management:** Live inventory manager to update product prices, stock availability, and descriptions.
- **Live Kitchen / Dispatch Queue:** Incoming order stream with one-click acceptance and courier dispatch dispatching.

### 🛡️ Platform Administrator (Control Tower)
- **Dynamic Zone Studio:** Create and customize delivery zones with configurable base fares, per-km rates, surge multipliers, and geographic radius limits.
- **Live Fleet Control Tower:** Real-time nationwide map visualization of active orders, delivery agents, and service zones.
- **Financial & Operations Reports:** Generate and download comprehensive Excel workbooks (`.xlsx`) powered by MongoDB aggregation pipelines.

---

## 💻 Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend Web** | React 18 (Pure JSX), Vite, Tailwind CSS, Leaflet Maps, Lucide Icons |
| **State & Localization** | React Context (`AppContext`, `LanguageContext`), Custom i18n Dictionary |
| **Backend Server** | Node.js (v20+ ES Modules), Express.js, Socket.IO |
| **Database & ODM** | MongoDB Atlas, Mongoose (with GeoJSON 2dsphere indexing) |
| **Payment Gateway** | Razorpay Node.js SDK (with cryptographic HMAC webhook verification) |
| **Report Generation** | ExcelJS (Stylized operational spreadsheets) |
| **Security Hardening** | Helmet, Express-Mongo-Sanitize, Express-Rate-Limit, Crypto HMAC SHA-256 |

> **Note on JavaScript:** The entire codebase is strictly written in modern pure ECMAScript (JavaScript / JSX). There is **zero TypeScript overhead**, ensuring lightning-fast builds and zero transpilation complexity.

---

## 🔒 Security Architecture

1. **Strict CORS Whitelisting:** Wildcard `*` origins are completely disabled in production. Only authorized client domains are permitted.
2. **Cryptographic Signed URLs:** All uploaded KYC documents and sensitive files are served through time-limited HMAC SHA-256 signatures (`verifySignedDocumentToken`), preventing IDOR (Insecure Direct Object Reference) vulnerabilities.
3. **NoSQL Injection Defense:** `express-mongo-sanitize` strips malicious `$where` and `$gt` operators from all incoming query parameters and request bodies.
4. **WebSocket Room Isolation:** Socket handshakes require valid JWT tokens. Sockets can only join specific order tracking rooms (`order:{orderId}`) if they are the verified customer, assigned rider, merchant, or platform admin.
5. **Zero Stack Trace Leakage:** Production error handling middleware sanitizes unexpected exceptions into clean, generic status payloads.

---

## 📂 Directory Structure

```
nearby-app/
├── backend/
│   ├── config/             # Database connection, JWT & Mongoose setup
│   ├── controllers/        # Business logic (Auth, Orders, Shops, Zones, Reports)
│   ├── middleware/         # Auth, Roles, Security (Helmet/CORS), RateLimit, ErrorHandler
│   ├── models/             # Mongoose schemas (User, Order, Zone, Shop, Complaint, Approval)
│   ├── routes/             # REST API routers (/api/orders, /api/auth, /api/reports, etc.)
│   ├── scripts/            # run_all_tests.js, seedAdmin.js, seedDemoShops.js
│   ├── services/           # Travel estimate, Razorpay, Report generator, Storage, Email
│   ├── sockets/            # Socket.IO connection handling & telemetry broadcasting
│   ├── tests/              # 5 automated test suites (Auth, Orders, Sockets, Payments, Step 7)
│   ├── uploads/            # Secure local filesystem storage for uploaded files
│   ├── eslint.config.js    # Backend ESLint configuration
│   ├── index.js            # Express server bootstrap & WebSocket attachment
│   ├── package.json        # Backend dependencies & npm scripts (test, lint, dev)
│   └── .env.example        # Backend environment template
│
├── frontend/
│   ├── public/             # PWA manifest, service worker, icons, assets
│   ├── src/
│   │   ├── components/     # Reusable UI components (Navbar, Modal, Maps, LanguageToggle)
│   │   ├── context/        # React context (Auth, Theme, Cart, Language)
│   │   ├── i18n/           # English & Tamil translations dictionary
│   │   ├── pages/          # Role-based pages (Customer, Agent, Shop, Admin)
│   │   ├── services/       # Client API and Socket.IO connection handlers
│   │   ├── utils/          # JWT helper, storage, date utilities
│   │   ├── App.jsx         # Client routing & layout definitions
│   │   ├── main.jsx        # React DOM entry point
│   │   └── index.css       # Tailwind CSS directives & global styling
│   ├── index.html          # HTML entry point (GIS, Leaflet, Inter/Playfair fonts)
│   ├── eslint.config.js    # Frontend ESLint configuration
│   ├── vercel.json         # Vercel SPA routing & security headers
│   ├── vite.config.js      # Vite bundler configuration
│   └── .env.example        # Frontend environment template
│
├── .github/
│   └── workflows/
│       └── ci.yml          # GitHub Actions automated test, lint & build pipeline
├── render.yaml             # Render infrastructure configuration
├── README.md               # Project documentation
└── package.json            # Root workspace scripts
```

---

## 🛠️ Getting Started (Local Development)

### Prerequisites
- **Node.js**: v20.0.0 or higher
- **MongoDB**: Active MongoDB Atlas cluster or local MongoDB instance
- **npm**: v9.0.0 or higher

### Step 1: Clone the Repository
```bash
git clone <repository-url>
cd nearby-app
```

### Step 2: Configure Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` with your credentials:
```ini
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/nearby_delivery
JWT_SECRET=super_secret_jwt_key_at_least_32_chars_long
FRONTEND_URL=http://localhost:5173
```

Start the backend development server:
```bash
npm run dev
# Server listening at http://localhost:5000
```

### Step 3: Configure Frontend
In a new terminal window:
```bash
cd frontend
npm install
cp .env.example .env
```
Edit `frontend/.env`:
```ini
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:
```bash
npm run dev
# Vite client ready at http://localhost:5173
```

### Step 4: Create Initial Service Zone (Required)
> [!IMPORTANT]
> **Create a zone before orders work:** The platform operates strictly fail-closed. If there are no active zones, orders and shop dispatches are blocked with `OUTSIDE_SERVICE_AREA`. An admin must create the first service zone from the Admin Portal (`ServiceZoneManager` / `/admin`) or via `POST /api/zones` (specifying `name`, `city`, `lat`, `lng`, `radiusKm`, `baseFare`, `perKmFare`, `maxDeliveryKm`) before customer orders can be placed.
>
> In non-production development environments, you can seed sample merchant shops into an active zone by running:
> ```bash
> cd backend
> node scripts/seedDemoShops.js
> ```

---

## 🔑 Environment Variables Dictionary

### Backend (`backend/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `PORT` | No | `5000` | Port for Express & Socket.IO server |
| `NODE_ENV` | Yes | `development` | Environment mode (`development` / `production` / `test`) |
| `MONGODB_URI` | Yes | — | MongoDB Atlas connection URI string |
| `JWT_SECRET` | Yes | — | Minimum 32-character secret key used for signing authentication tokens |
| `FRONTEND_URL` | Yes | `http://localhost:5173` | Whitelisted client URL for CORS headers |
| `BACKEND_URL` | No | `http://localhost:5000` | Fully-qualified public URL of backend |
| `ADMIN_EMAIL` | Optional | `admin@nearby.in` | Bootstrap master admin account email |
| `ADMIN_PASSWORD` | Optional | — | Bootstrap master admin account password |
| `GEMINI_API_KEY` | Optional | — | Google Gemini API key for errand negotiation assistance |
| `GOOGLE_CLIENT_ID` | Optional | — | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | — | Google Cloud OAuth 2.0 Client Secret |
| `RAZORPAY_KEY_ID` | Optional | — | Razorpay API key identifier for payments |
| `RAZORPAY_KEY_SECRET` | Optional | — | Razorpay secret key for checkout verification |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | — | Razorpay secret for payment webhook signature validation |
| `CLOUDINARY_CLOUD_NAME` | Optional | — | Cloudinary cloud storage name (for KYC documents) |
| `CLOUDINARY_API_KEY` | Optional | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | — | Cloudinary API secret |
| `FAST2SMS_API_KEY` | Optional | — | Fast2SMS provider API key for SMS OTP delivery |
| `TWILIO_ACCOUNT_SID` | Optional | — | Twilio Account SID for international SMS |
| `TWILIO_AUTH_TOKEN` | Optional | — | Twilio Auth Token |
| `TWILIO_PHONE_NUMBER` | Optional | — | Twilio caller phone number |
| `SMTP_HOST` | Optional | `smtp.gmail.com` | SMTP host for transactional emails |
| `SMTP_PORT` | Optional | `587` | SMTP port |
| `SMTP_USER` | Optional | — | SMTP username / sender address |
| `SMTP_PASS` | Optional | — | SMTP application password |
| `EMAIL_FROM` | Optional | `Nearby Delivery <no-reply@nearby.in>` | From header for outgoing notification emails |

### Frontend (`frontend/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `VITE_API_URL` | Yes | `http://localhost:5000/api` | Base API endpoint URL for Axios / Fetch requests |
| `VITE_GOOGLE_CLIENT_ID` | Optional | — | Google OAuth Client ID for Google Sign-In button |
| `VITE_RAZORPAY_KEY_ID` | Optional | — | Razorpay public key ID for checkout modal |

---

## 🧪 Testing & Quality Assurance

Nearby includes a comprehensive automated quality and security test suite covering authentication, role tampering, order state transitions, OTP guards, WebSocket isolation, Razorpay payment idempotency, and customer/shop features.

### Run All Unit & Security Tests
```bash
cd backend
npm test
```

Expected Output:
```
============================================================
🚀 RUNNING NEARBY PRODUCTION QUALITY & SECURITY TEST SUITE
============================================================

--- Test Suite: Authentication, Token Lifecycle & Role Tampering ---
  ✅ PASS: Valid Google OAuth ID token successfully verified
  ✅ PASS: Customer blocked from admin routes (Zero privilege escalation)
  ✅ PASS: Deactivated account rejected
  ...
--- Test Suite: Order Lifecycle State Machine & OTP Guard ---
  ✅ PASS: Transition from PLACED -> CONFIRMED allowed
  ✅ PASS: Illegal jump from PLACED directly to DELIVERED blocked
  ✅ PASS: Matching 6-digit delivery OTP unlocks successful package handover
  ...
--- Test Suite: WebSocket / Socket.IO Authorization, Room Security & Telemetry ---
  ✅ PASS: Socket connection authenticated via valid JWT token in handshake
  ✅ PASS: Unrelated customer blocked from room access (Zero IDOR / eavesdropping)
  ✅ PASS: 3-second GPS telemetry throttle enforced
  ...
--- Test Suite: Razorpay Payments, Webhook Security & COD Ledger ---
  ✅ PASS: Rupee amount ₹149.50 converted to integer paise 14950
  ✅ PASS: Webhook signature verified using raw Buffer
  ✅ PASS: Duplicate payment.captured event ignored idempotently
  ...
--- Test Suite 5: Step 7 Missing Customer & Shop Features ---
  ✅ PASS: FCM token successfully registered for user
  ✅ PASS: In-app order chat participant authorization verified
  ✅ PASS: Dual ratings running average math verified
  ✅ PASS: Reorder inventory & catalog stock adaptation verified
  ...
--- Test Suite: Production Security Hardening & HMAC URLs ---
  ✅ PASS: CORS origins whitelist configured (No wildcard * in production)
  ✅ PASS: Cryptographic HMAC SHA-256 token generated
  ✅ PASS: Document name tampering blocked (Anti-IDOR protection)

============================================================
🏁 TEST EXECUTION COMPLETE: 167 Passed, 0 Failed
============================================================
```

### Code Style & Linting
Validate backend and frontend code quality:
```bash
# In backend/
npm run lint

# In frontend/
npm run lint
```

### Validate Frontend Production Build
```bash
cd frontend
npm run build
```

---

## 📊 Operational Reports & Excel Export

Platform administrators, merchants, and delivery partners can extract analytical reports directly in JSON or formatted Microsoft Excel (`.xlsx`) format.

### Endpoints
- **Orders Report:** `GET /api/reports/orders?format=xlsx&from=2026-01-01&to=2026-12-31`
- **Merchant Sales Performance:** `GET /api/reports/shop-sales?format=xlsx`
- **Rider Deliveries & Payouts:** `GET /api/reports/agent-deliveries?format=xlsx`

Each generated Excel workbook features branded headers, styled column widths, and aggregated summary calculations.

---

## 🚢 Production Deployment (Render & Vercel)

### Backend Deployment on Render
1. Connect your repository to [Render](https://render.com).
2. Create a new **Web Service** using the root `render.yaml` blueprint or manual configuration:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
   - **Health Check Path:** `/api/health`
3. Add your production environment variables (`MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, etc.).

### Frontend Deployment on Vercel
1. Connect your repository to [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite**.
4. Set Build Command: `npm run build` and Output Directory: `dist`.
5. Add environment variable:
   - `VITE_API_URL`: `https://your-backend-service.onrender.com/api`
6. `vercel.json` will automatically configure client-side SPA routing and security response headers.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
