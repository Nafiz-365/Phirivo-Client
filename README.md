# Phirivo

Phirivo is a full-stack, role-based community marketplace for pre-owned goods.
Its verified-seller, moderated-listing, secure-payment, review, analytics, and
AI-assisted shopping flows help users give good things a second life.

## Live deployment

- Live site: **TBD — add the production URL before submission**
- Client repository: **TBD**
- Server repository: **TBD**

## Test accounts

Create or promote accounts using the production database. Use the following
credentials format before submission:

- Admin: `TBD`
- Seller: `TBD`
- Buyer: `TBD`

For local Stripe testing, use card `4242 4242 4242 4242`, an expiry date in the
future, and any valid CVC.

## Core features

- BetterAuth registration, login, MongoDB sessions, JWT, and role protection
- Buyer, approved-seller, pending-seller, and admin dashboards
- Listing creation, editing, soft deletion, moderation, filtering, sorting, and pagination
- Stripe checkout, server-side amount validation, webhook verification, and orders
- Delivered-order reviews with database uniqueness
- Wishlist and seller application workflows
- MongoDB aggregation analytics for platform administration
- Bechedaw Assistant AI shopping chat routed through the Express backend

## Client setup

Use Node.js 20 or newer. Copy `.env.example` to `.env.local` and fill in the
values. Copy the server's `.env.example` to `../phirivo-server/.env`.
Both applications must use the same `MONGODB_URI` and `MONGODB_DB_NAME`.
Set `IMGBB_API_KEY` in the client `.env.local` to enable authenticated public
profile and listing image uploads. Set `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for private identity-document
uploads and admin-only viewing. Keep these values server-only; never use a
`NEXT_PUBLIC_` prefix.

```bash
npm install
npm run dev
```

The client runs on `http://localhost:3000`.

## Server setup

```bash
cd ../phirivo-server
npm install
npm run dev
```

The API runs on `http://localhost:8000`.

## Client/server boundary

- The browser calls public category and listing endpoints directly.
- Authenticated requests go through the Next.js `/api/backend` proxy.
- The proxy gets a BetterAuth JWT; Express verifies it using the client's JWKS
  endpoint and refreshes role and seller status from MongoDB.
- Stripe webhooks go directly to the Express `/payments/webhook` endpoint.

Keep real credentials in ignored `.env.local` and `.env` files. Never commit
MongoDB credentials, BetterAuth secrets, Stripe keys, or OpenAI keys. See the
Phirivo server repository README for backend routes and setup.

## Main npm packages

### Client

- Next.js 16, React 19, TypeScript 5
- Tailwind CSS 4
- Base UI and local shadcn-style components
- BetterAuth 1.7
- TanStack Query 5
- Motion 15
- Zod 4
- Lucide React and Sonner

### Server

- Express 4
- MongoDB 7 native driver
- BetterAuth-compatible jose JWKS verification
- Zod 4
- Stripe 17
- OpenAI 4
- CORS and express-rate-limit
