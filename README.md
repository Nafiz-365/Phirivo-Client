# Phirivo

> A full-stack, role-based community marketplace for pre-owned goods in Bangladesh — built around verified sellers, moderated listings, secure BDT payments, real-time notifications, and an AI shopping assistant.

[![Live Site](https://img.shields.io/badge/Live%20Site-phirivo--client.vercel.app-0f3d2e?style=flat-square&logo=vercel&logoColor=white)](https://phirivo-client.vercel.app/)
[![Client Repo](https://img.shields.io/badge/Client-Phirivo--Client-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Nafiz-365/Phirivo-Client)
[![Server Repo](https://img.shields.io/badge/Server-Phirivo--Server-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Nafiz-365/Phirivo-Server)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7%20Native%20Driver-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Stripe](https://img.shields.io/badge/Payments-Stripe%20BDT-635BFF?style=flat-square&logo=stripe&logoColor=white)](https://stripe.com/)

## Links

- **Live site:** https://phirivo-client.vercel.app/
- **Client repository:** https://github.com/Nafiz-365/Phirivo-Client
- **Server repository:** https://github.com/Nafiz-365/Phirivo-Server

---

## Overview

Phirivo connects everyday buyers and verified sellers across Bangladesh. Every seller submits business details and an identity document stored privately on Cloudinary before they can publish listings. New listings stay pending until approved by an admin, payments are processed securely in BDT through Stripe Checkout, and only buyers with a delivered order can leave a review.

This repository contains the **Next.js 16 App Router frontend**, **BetterAuth authentication layer**, **BFF API proxy**, and **server-side upload/document endpoints**. The companion Express + MongoDB API lives in [`Phirivo-Server`](https://github.com/Nafiz-365/Phirivo-Server).

---

## Key Features

### Public Marketplace
- **Animated Landing Page:** Full-bleed crossfade hero slideshow, smooth marquee highlight strip, city quick-filters, featured listings, category exploration, buyer/seller paths, and community reviews.
- **Browse & Search:** Keyword search, category pill bar, condition filter (`new`, `like-new`, `used`, `refurbished`), location & quick city chips, min/max BDT price range, sorting (`newest`, `popularity`, `priceAsc`, `priceDesc`), pagination, and responsive 2-column mobile cards.
- **Categories Directory:** Live category filtering with image previews and empty-state guidance.
- **Listing Details:** Image gallery, seller info, condition/location metadata, purchase dialog, mobile sticky buy bar, and listing reviews.
- **Public Seller Shopfronts (`/shops/[slug]`):** Dedicated shop pages with banner visuals, shareable links, seller rating aggregates, and paginated approved listings.
- **Phirivo AI Assistant:** Floating, responsive chat drawer powered by Google Gemini (`gemini-3.5-flash-lite`) via the Express backend, grounded strictly on approved marketplace listings with interactive recommendation cards and rate limiting.

### Authentication & Role-Based Access
- **BetterAuth + MongoDB Adapter:** Email/password registration and login, optional Google OAuth, database-backed sessions (`cookieCache` disabled for immediate role/ban updates), and JWT issuance.
- **Next.js 16 Proxy Guard (`src/proxy.ts`):** Protects `/dashboard/:path*`, bounces banned users, and routes users by role (`admin`, approved `seller`, pending/rejected `seller`, and `user`).
- **Authoritative Express Verification:** Verifies BetterAuth JWTs against `${CLIENT_URL}/api/auth/jwks`, then reloads `role`, `sellerStatus`, and ban/suspension state from MongoDB on every request.

### Role-Specific Dashboards
- **Buyer Dashboard (`/dashboard/user/*`):** Overview stats, orders list & detail (resume Stripe payment, confirm delivery, leave one review per delivered order), wishlist toggle, review history, seller application flow, and profile settings.
- **Seller Dashboard (`/dashboard/seller/*`):** Sales overview & metrics, listing creation/editing/soft-delete with photo management and live preview cards, incoming sales fulfillment (`confirmed` → `shipped`), purchases shortcut, shop banner/profile settings, and pending/rejected application status view.
- **Admin Dashboard (`/dashboard/admin/*`):** Platform analytics overview plus dedicated, responsive management pages with slide-over review drawers and confirmation modals for:
  - **Users** (search, role/status filters, ban/unban, promote to seller, suspend/unsuspend)
  - **Seller Applications** (business details, private ID document proxy viewer, approve/reject, suspend)
  - **Listings** (gallery & seller inspection drawer, approve/reject, feature toggle)
  - **Categories** (create, edit, live image preview, visibility toggle, delete protection)
  - **Orders** (search, fulfillment/payment/date filters, shipping info, Stripe refunds)
  - **Transactions** (receipt drawer with copyable Stripe Payment Intent / Transaction / Order IDs)
  - **Reviews** (star distribution, search, details drawer, moderation delete)
  - **Profile** (admin account details)

### Real-Time Notifications & Media
- **Live Notification Center:** Server-Sent Events (SSE) proxied through `/api/notifications/stream` with 15-second polling fallback and read-state management.
- **Public Image Uploads:** Authenticated profile and listing image uploads via `/api/upload/image` backed by ImgBB (JPEG/PNG/WebP, max 5 MB, origin-checked).
- **Private Identity Documents:** Authenticated Cloudinary uploads (`type: "authenticated"`) via `/api/upload/identity-document` (PDF/JPEG/PNG/WebP, max 10 MB), streamed exclusively to admins via `/api/admin/seller-applications/[id]/document` with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.

### Checkout & Payments
- **Two-Step Order Flow:** `POST /orders` creates a pending order, followed by `POST /payments/initiate` to create a Stripe Checkout Session in BDT using the server-stored order amount.
- **Signed Webhooks:** Stripe sends `checkout.session.completed` directly to `POST /payments/webhook` on Express (raw body + signature verification). Completion executes inside a MongoDB transaction to record payment, confirm the order, mark the listing `sold`, and notify the buyer.
- **Admin Refunds:** Processed directly through Stripe from the Admin Orders drawer.

---

## Architecture

```mermaid
flowchart LR
    Browser["Browser (React 19 + TanStack Query)"]
    Next["phirivo-client (Next.js 16 :3000)"]
    Proxy["src/proxy.ts (/dashboard/* guard)"]
    BFF["/api/backend/[...path] (BFF Proxy)"]
    SSE["/api/notifications/stream (SSE Proxy)"]
    AuthAPI["/api/auth/[...all] (BetterAuth)"]
    UploadImg["/api/upload/image"]
    UploadDoc["/api/upload/identity-document"]
    AdminDoc["/api/admin/seller-applications/[id]/document"]
    Express["phirivo-server (Express 4 :8000)"]
    Mongo[("MongoDB (phirivo)")]
    Stripe["Stripe Checkout & Webhooks"]
    ImgBB["ImgBB API"]
    Cloud["Cloudinary (Private)"]
    Gemini["Google Gemini API"]

    Browser -->|"public reads (/listings, /categories, /shops, /reviews/featured)"| Express
    Browser -->|"auth / sessions"| AuthAPI
    Browser -->|"authenticated API"| BFF
    Browser -->|"live notifications"| SSE
    Browser -->|"profile / listing images"| UploadImg --> ImgBB
    Browser -->|"seller NID / ID docs"| UploadDoc --> Cloud
    Browser -->|"admin ID review"| AdminDoc --> Cloud
    Browser -->|"/dashboard/*"| Proxy --> Mongo

    BFF -->|"1. verify session + fetch JWT"| AuthAPI
    BFF -->|"2. Authorization: Bearer JWT"| Express
    SSE -->|"Bearer JWT stream"| Express
    AuthAPI --> Mongo
    Express -->|"JWKS verify"| AuthAPI
    Express --> Mongo
    Express --> Stripe
    Express --> Gemini
    Stripe -->|"POST /payments/webhook (raw body)"| Express
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16.5 (App Router, Turbopack, React Compiler), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS 4, Base UI (`@base-ui/react`), local shadcn-style (`base-nova`) components, Lucide React, Motion 15, Sonner |
| **State & Validation** | TanStack Query v5, Zod 4 |
| **Authentication** | BetterAuth 1.7 (`mongodb-adapter`, `jwt` plugin), `jose` remote JWKS verification |
| **Backend** | Express 4 (ESM), Node.js 20+, CORS, `express-rate-limit` |
| **Database** | MongoDB 7 native driver (shared `phirivo` database; singular `user` collection) |
| **Payments** | Stripe 17 Checkout Sessions, signed webhooks, refunds (BDT) |
| **Media & AI** | ImgBB (public images), Cloudinary (private authenticated documents), Google Gemini (`gemini-3.5-flash-lite`) |

---

## Route Overview

### Frontend Routes (`phirivo-client`)
- **Public:** `/`, `/browse`, `/categories`, `/listings/[id]`, `/shops/[slug]`, `/about`, `/contact`, `/terms`, `/privacy`, `/unauthorized`
- **Auth:** `/login`, `/register`
- **Buyer:** `/dashboard/user`, `/dashboard/user/orders`, `/dashboard/user/orders/[id]`, `/dashboard/user/wishlist`, `/dashboard/user/reviews`, `/dashboard/user/become-seller`, `/dashboard/user/profile`
- **Seller:** `/dashboard/seller`, `/dashboard/seller/pending`, `/dashboard/seller/listings`, `/dashboard/seller/listings/create`, `/dashboard/seller/listings/[id]/edit`, `/dashboard/seller/sales`, `/dashboard/seller/purchases`, `/dashboard/seller/profile`
- **Admin:** `/dashboard/admin`, `/dashboard/admin/users`, `/dashboard/admin/sellers`, `/dashboard/admin/listings`, `/dashboard/admin/categories`, `/dashboard/admin/orders`, `/dashboard/admin/transactions`, `/dashboard/admin/reviews`, `/dashboard/admin/profile`

### Next.js Route Handlers
| Route | Purpose |
| --- | --- |
| `GET/POST /api/auth/[...all]` | BetterAuth handler (sessions, signup, login, OAuth, JWKS, JWT token) |
| `ALL /api/backend/[...path]` | Authenticated BFF proxy to Express (with `PUBLIC_ROUTES` allowlist) |
| `GET /api/notifications/stream` | Session-checked SSE notification proxy to Express |
| `POST /api/upload/image` | Authenticated ImgBB image upload (profile & approved-seller listing photos) |
| `POST /api/upload/identity-document` | Authenticated private Cloudinary document upload |
| `GET /api/admin/seller-applications/[id]/document` | Admin-only signed proxy stream for private identity documents |

### Backend API Prefixes (`phirivo-server`)
| Prefix | Purpose |
| --- | --- |
| `/health/db` | Database connectivity and collection counts |
| `/categories` | Public active categories |
| `/listings` | Public search/filter/featured/detail, seller CRUD, admin moderation & featuring |
| `/shops` | Public seller shopfronts (`/shops/:slug`) with rating aggregates and paginated listings |
| `/seller-applications` | Application submission, document reference attachment, admin review |
| `/orders` | Buyer orders, seller sales, dashboard stats, guarded status transitions |
| `/payments` | Stripe Checkout initiation and raw-body signed webhook |
| `/reviews` | Featured testimonials, listing reviews, delivered-order review creation, admin delete |
| `/users` | Profile, wishlist array, notifications, notification SSE stream |
| `/admin` | Platform analytics, users, listings (with category/seller lookup), categories, orders, Stripe refunds, payments, reviews |
| `/ai` | Rate-limited Gemini shopping assistant grounded on approved listings |

---

## Project Structure

```text
phirivo-client/
├── docs/                           # Architecture & dashboard handoff notes
├── public/images/                  # Static branding & hero slideshow assets
└── src/
    ├── app/
    │   ├── api/                    # Auth, BFF proxy, SSE stream, uploads, admin doc proxy
    │   ├── dashboard/
    │   │   ├── admin/              # Dedicated admin management pages
    │   │   ├── seller/             # Seller workspace & listing editor
    │   │   └── user/               # Buyer workspace, orders, wishlist, reviews
    │   ├── browse/                 # Filterable marketplace catalog
    │   ├── categories/             # Category directory
    │   ├── listings/[id]/          # Listing detail & checkout dialog
    │   ├── shops/[slug]/           # Public seller shopfront
    │   ├── login/ & register/      # Auth pages
    │   └── page.tsx                # Landing page
    ├── components/
    │   ├── common/                 # Navbar, Footer, HeroSlideshow, Marquee, AI Assistant, Loader, MotionPrimitives
    │   ├── dashboard/              # DashboardShell, profile & seller form modules
    │   ├── listings/               # Gallery, checkout, purchase card, reviews
    │   ├── notifications/          # Bell, notification center, actions
    │   ├── shop/                   # Shop banner & share button
    │   └── ui/                     # Base UI + shadcn-style primitives
    ├── context/AuthContext.tsx     # Client auth session wrapper
    ├── lib/                        # BetterAuth config, API helpers, Zod schemas, Cloudinary
    └── proxy.ts                    # Next.js 16 route protection for /dashboard/*
```

---

## Local Development Setup

### Prerequisites
- **Node.js 20+** and **npm**
- **MongoDB** (Atlas or local **replica set** — required for Stripe webhook transactions)
- Optional keys for **Google OAuth**, **ImgBB**, **Cloudinary**, **Stripe**, and **Gemini**

### 1. Client Setup (`phirivo-client`)

```bash
git clone https://github.com/Nafiz-365/Phirivo-Client.git
cd Phirivo-Client
npm install
cp .env.example .env.local
npm run dev
```

Runs at `http://localhost:3000`.

### 2. Server Setup (`phirivo-server`)

```bash
git clone https://github.com/Nafiz-365/Phirivo-Server.git
cd ../Phirivo-Server
npm install
cp .env.example .env
npm run dev
```

Runs at `http://localhost:8000`. Verify database connectivity at `http://localhost:8000/health/db`.

### 3. Local Stripe Webhook Forwarding (Optional)

```bash
stripe listen --forward-to localhost:8000/payments/webhook
```

Copy the printed `whsec_...` secret into `phirivo-server/.env` as `STRIPE_WEBHOOK_SECRET` and restart the server.

---

## Environment Variables

### Client (`.env.local` or `.env`)

| Variable | Required | Scope | Description |
| --- | --- | --- | --- |
| `BETTER_AUTH_SECRET` | Yes | Server | Random secret (32+ chars) for BetterAuth signing |
| `BETTER_AUTH_URL` | Yes | Server | Base URL of this app (`http://localhost:3000` locally, Vercel URL in prod) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public | Same base URL for browser BetterAuth client |
| `MONGODB_URI` | Yes | Server | MongoDB connection string (shared with server) |
| `MONGODB_DB_NAME` | Yes | Server | Database name (default: `phirivo`) |
| `API_BASE_URL` | Yes | Server | Express API URL for BFF proxy |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Public | Express API URL for public browser reads |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | Server | Enables Google OAuth sign-in |
| `IMGBB_API_KEY` | No | Server | Enables authenticated profile & listing image uploads |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | No | Server | Enables private seller identity-document uploads & admin viewing |

### Server (`phirivo-server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port (default: `8000`) |
| `NODE_ENV` | Yes | `development` or `production` (restricts CORS to `CLIENT_URL` in prod) |
| `MONGODB_URI` | Yes | Same MongoDB URI as client (replica set required for payment transactions) |
| `MONGODB_DB_NAME` | Yes | Same database name as client (`phirivo`) |
| `CLIENT_URL` | Yes | Frontend URL for CORS and BetterAuth JWKS verification |
| `STRIPE_SECRET_KEY` | No | Stripe secret key (`sk_test_...` / `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe signing secret (`whsec_...`) for `POST /payments/webhook` |
| `GEMINI_API_KEY` | No | Enables `/ai/chat` assistant endpoint |

> **Security:** Never prefix server secrets (`MONGODB_*`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `IMGBB_API_KEY`, `CLOUDINARY_*`, `STRIPE_*`, `GEMINI_API_KEY`) with `NEXT_PUBLIC_`, and never commit `.env` files.

---

## Scripts

```bash
# Client (phirivo-client)
npm run dev          # Start Next.js dev server (:3000)
npm run lint         # Run ESLint (flat config)
npx tsc --noEmit     # TypeScript typecheck
npm run build        # Production build

# Server (phirivo-server)
npm run dev          # Start Express with Nodemon (:8000)
npm start            # Start Express in production
```

---

## Deployment Checklist

1. **Client (Vercel):**
   - Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to your exact Vercel URL (no trailing slash).
   - Set `API_BASE_URL` and `NEXT_PUBLIC_API_BASE_URL` to your deployed backend URL.
   - Set `MONGODB_URI`, `MONGODB_DB_NAME`, `BETTER_AUTH_SECRET`, and upload provider keys.
   - Redeploy whenever `NEXT_PUBLIC_*` variables change.
2. **Server (Render / Railway / VPS):**
   - Set `NODE_ENV=production` and `CLIENT_URL=https://phirivo-client.vercel.app`.
   - Set `MONGODB_URI` (Atlas replica set), `MONGODB_DB_NAME`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `GEMINI_API_KEY`.
3. **Stripe Webhook:**
   - Add endpoint `https://<YOUR-BACKEND-DOMAIN>/payments/webhook` listening to `checkout.session.completed`.
4. **Google OAuth (if enabled):**
   - Add `https://phirivo-client.vercel.app/api/auth/callback/google` as an authorized redirect URI.
5. **MongoDB Atlas:**
   - Ensure Network Access allows your hosting provider's IPs (`0.0.0.0/0` for dynamic Vercel IPs).

---

## Security & Architecture Notes

- **Authoritative Permissions:** Hiding UI links is never treated as access control. Both `src/proxy.ts` and Express middleware enforce RBAC independently against live MongoDB records.
- **No Session Cookie Cache:** BetterAuth `session.cookieCache` is intentionally disabled so admin bans, suspensions, and seller approvals take effect immediately.
- **Safe Redirects & Origin Checks:** Login `callbackUrl` is validated against open redirects; upload endpoints verify request origin.
- **Database Integrity:** Unique indexes prevent duplicate paid payments per order (`orderId` partial unique index) and duplicate reviews per order (`orderId` unique index).

---

## Author

Built by **Nafiz Kamal Talha** — [GitHub](https://github.com/Nafiz-365)

## License

ISC
