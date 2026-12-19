# Phirivo system overview

## Product

Phirivo is a community marketplace for pre-owned goods. Buyers browse approved listings, place orders, pay through Stripe, track delivery, and review sellers. Sellers apply for approval before listing goods. Administrators moderate listings and seller applications and manage marketplace data.

Phirivo's AI shopping assistant uses approved listing data from the API when answering product questions.

## Repository boundaries

| Application | Repository path | Primary responsibility |
| --- | --- | --- |
| Web client | `phirivo-client` | Next.js App Router UI, BetterAuth session handling, frontend API proxy, and upload endpoints. |
| API server | `phirivo-server` | Express API, role enforcement, marketplace workflows, MongoDB access, Stripe integration, and AI requests. |
| Database | MongoDB | Shared persistence for BetterAuth users and marketplace collections. |

Both applications use the same `MONGODB_URI` and `MONGODB_DB_NAME`. BetterAuth owns the singular `user` collection; the API accesses that collection alongside marketplace collections.

## Request architecture

```text
Browser
  ├─ Public catalog requests ───────────────> Express API
  ├─ Authenticated marketplace requests ───> Next.js /api/backend ──> Express API
  ├─ Authentication and session requests ──> Next.js BetterAuth routes
  └─ Image/document uploads ────────────────> Next.js upload routes ──> ImgBB or Cloudinary

Stripe
  └─ Signed checkout webhook ──────────────> Express /payments/webhook

Express API
  ├─ Verifies BetterAuth JWTs against the client JWKS endpoint
  ├─ Reloads current user role/status from MongoDB
  └─ Reads and writes marketplace collections in MongoDB
```

Public category and listing reads may go directly from the browser to the API. Authenticated API calls use the client backend-for-frontend route, which obtains a BetterAuth JWT and forwards it to Express. The server verifies the JWT and hydrates authorization fields from the database.

## Main user journeys

### Buyer

1. Register or sign in through BetterAuth.
2. Browse approved, non-deleted listings and active categories.
3. Create an order for an eligible listing.
4. Pay through Stripe Checkout.
5. After shipment, mark the order delivered and submit one review.

Sellers and administrators also retain buyer-capable actions where the API uses the general authenticated-user guard.

### Seller

1. Register with seller intent or submit a seller application.
2. Upload an identity document to private Cloudinary storage.
3. Wait for an administrator to approve or reject the application.
4. Approved sellers create listings; new listings begin in `pending` moderation status.
5. Manage listings and sales; ship paid, confirmed orders.

### Administrator

Administrators review seller applications, moderate and feature listings, manage categories and users, inspect orders/payments/reviews, and view platform statistics.

## Role and state model

- `user` is the default authenticated role.
- `seller` accounts also carry `sellerStatus`, including `pending`, `approved`, or `rejected` values.
- `admin` grants administrative capabilities.
- Seller approval updates both the seller application and the user's role/status fields.
- The client proxy protects dashboard pages. Express independently enforces API permissions; client navigation is not an authorization boundary.

## External services

| Service | Use |
| --- | --- |
| BetterAuth | Email/password sessions, optional Google sign-in, and JWT/JWKS support. |
| MongoDB | Authentication and marketplace persistence. |
| Stripe | Checkout session creation and signed payment webhooks. |
| ImgBB | Authenticated profile and listing image uploads. |
| Cloudinary | Authenticated private identity-document uploads and short-lived admin downloads. |
| Google Gemini | Responses for Phirivo's AI assistant, grounded with matching approved listings. The API key stays in the server environment. |

## Operational notes

- The client README still contains deployment URL and repository URL placeholders.
- The API can start in standby mode when MongoDB is unavailable, but database-backed routes return service errors.
- The browser-facing assistant route is public and sends recent chat context and matching approved listing fields to Gemini. Do not add identity documents or other private user data to this payload.
- Review abuse controls and provider quotas before internet-facing production use.
- Seed-data and admin-promotion scripts were removed; initial categories and the first administrator need controlled deployment provisioning.
- This guide records architecture, not a complete security audit or production-readiness certification.
