# BerylCore / CommerceHub

Full-stack electronics e-commerce platform built with **React 19, TypeScript, Express 5, and MongoDB**, structured around a **15-module Modular Monolith backend** and an end-to-end **Storefront + Admin Operations Portal**.

**Live Demo:** [https://berylcore.onrender.com](https://berylcore.onrender.com)  
**Repository:** [https://github.com/trongbinh2k5-ctrl/CommerceHub](https://github.com/trongbinh2k5-ctrl/CommerceHub)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 5.9, Vite 7, React Router 7, TanStack React Query 5, Lucide React, `@fontsource/be-vietnam-pro` |
| **Motion & UI** | CSS Scroll-Driven Animations (`animation-timeline`), View Transitions API, `@starting-style`, `linear()` spring physics, `prefers-reduced-motion` |
| **Backend** | Node.js (>=22.12), Express 5, TypeScript, MongoDB, Mongoose 9, JWT, `bcryptjs` |
| **Integrations** | VNPay, SePay (`sepay-pg-node`), Giao Hàng Nhanh (GHN), Nodemailer / Gmail API OAuth, ExcelJS |
| **Security** | Helmet, strict CORS allowlist, tiered `express-rate-limit`, `Idempotency-Key` + `SHA-256` checkout hashing, RBAC, Admin Audit Log |
| **Testing & Deploy** | Node Test Runner (`tsx --test`) + `mongodb-memory-server` (29 test files), Vitest 4, Playwright 1.64 (19 E2E specs), Render + MongoDB Atlas |

---

## System Architecture

```mermaid
flowchart LR
  Client["React 19 SPA Storefront & Admin"] -->|"/api/* (Bearer JWT + Idempotency-Key)"| Security["Security Layer: Helmet / CORS / Rate Limit"]
  Security --> API["Express 5 Modular Monolith (15 Domain Modules)"]
  API --> DB[("MongoDB Atlas / Mongoose 9")]
  API --> Pay["Payments: VNPay & SePay + Refunds"]
  API --> Ship["Logistics: GHN Shipping API"]
  API --> Mail["Email: Gmail API OAuth / Nodemailer"]
```

### Backend Domain Modules (`server/src/modules`)
15 isolated domain modules separating customer storefront APIs and RBAC-protected staff/admin routes:
`addresses` · `auth` · `cart` · `categories` · `chat` · `coupons` · `dashboard` · `excel` · `operations` · `orders` · `payments` · `products` · `reviews` · `shipping` · `store`

---

## Key Features

### Customer Storefront
- **Product Discovery & Comparison:** Category hover mega-menus, multi-facet filtering (price, brand, stock), inline SVG brand logos, card-level technical specs, and side-by-side product comparison (`Compare`).
- **Checkout & Guest Buy Now:** Instant *Buy Now* flow, coupon application, address book management, COD, and online payment via **VNPay** / **SePay**.
- **Duplicate-Order Prevention:** `Idempotency-Key` validation + `SHA-256` request payload hashing (`checkout-idempotency.ts`) protects checkout retries and double-clicks.
- **Customer Support Chat:** Expandable `ChatWidget` with live store chat, automated product assistant, unread badges, and timed prompt pill animations.
- **After-Sales:** Order tracking, GHN shipment status, product reviews, warranty/return visibility, and refund status tracking.

### Staff & Admin Operations Portal
- **Operations & Inventory:** Product/SKU CRUD, GridFS/local media uploads, stock adjustments, and interactive browser-based **Excel** import/export preview (`ExcelJS` + spreadsheet sanitizer).
- **Order & Refund Workflow:** Order confirmation, GHN shipment creation, COD settlement verification, and refund processing.
- **Staff & Governance:** Role-based access control (`CUSTOMER`, `STAFF`, `ADMIN`), staff onboarding applications, forced temporary-password rotation, and admin **Audit Log**.

---

## Quick Start

### 1. Instant Demo Mode (Zero External DB Required)
Runs an ephemeral in-memory MongoDB replica set (`mongodb-memory-server`) — ideal for quick local evaluation:

```powershell
# Terminal 1 — Backend demo server (port 5001)
cd server
npm install
npm run dev:demo

# Terminal 2 — Frontend Vite dev server (port 5173)
cd client
npm install
$env:API_TARGET = "http://127.0.0.1:5001"
npm run dev
```

Demo accounts (temporary local DB only): `customer@demo.local`, `staff@demo.local`, `admin@demo.local` (Password: `DemoCommerce!2026`).

### 2. Full Local Setup (MongoDB Replica Set)
```powershell
# Install dependencies from repository root
npm run deps:install

# Configure server/.env based on server/.env.example
# Required: MONGODB_URI (replica set), JWT_ACCESS_SECRET (>=32 bytes), CORS_ORIGINS
```

Start backend and frontend in separate terminals:
```powershell
npm run dev --prefix server
npm run dev --prefix client
```

### 3. Production Build & Single-Host Start (Render)
```powershell
npm run build   # Builds client/dist and server/dist
npm start       # Runs node server/dist/index.js (set SERVE_FRONTEND=true to serve client/dist)
```

---

## Testing & Verification

| Suite | Command | Coverage |
| --- | --- | --- |
| **Backend Integration & Security** | `npm test --prefix server` | 29 test suites (`auth` race conditions, checkout idempotency, VNPay/SePay, GHN, Excel security, RBAC) |
| **Backend Security Only** | `npm run test:security --prefix server` | Rate limiting, headers, authorization boundaries |
| **Frontend Unit & Build** | `npm test --prefix client && npm run build --prefix client` | Vitest unit tests & strict TypeScript check |
| **End-to-End (Playwright)** | `npm run test:e2e --prefix client` | 19 browser specs (commerce flow, buy now, compare, chat, refunds, motion, responsive layout) |

---

## Project Documentation (Vietnamese Guides)

Internal guides, architecture notes, and QA records remain available in the repository:
- **Setup & Operations:** [Hướng dẫn tự vận hành](HUONG-DAN-TU-VAN-HANH.md) · [Frontend Guide](client/README.md) · [Deploy Render](DEPLOY-RENDER.md) · [Admin Accounts](HUONG-DAN-TAO-VA-XOA-ADMIN.md) · [Staff Management](STAFF-MANAGEMENT.md)
- **Integrations:** [SePay Setup](SEPAY-SETUP.md) · [VNPay Setup](VNPAY-SETUP.md) · [GHN Setup](GHN-SETUP.md) · [Gmail API Setup](GMAIL-API-SETUP.md) · [Excel Guide](EXCEL-GUIDE.md) · [Chat Guide](CHAT-GUIDE.md)
- **Security & QA Reports:** [Backend Security](server/SECURITY.md) · [Security Review](SECURITY-REVIEW-2026-11-12.md) · [Security Study](SECURITY-STUDY.md) · [QA Report (24/11/2026)](QA-REPORT-2026-11-24.md) · [Interview Prep](INTERVIEW-GUIDE.md)
