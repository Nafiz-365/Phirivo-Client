# Client/API integration

## Request paths

| Request class | Path |
| --- | --- |
| Public catalog reads | Browser directly to `NEXT_PUBLIC_API_BASE_URL`, defaulting to `http://localhost:8000`. |
| Authenticated marketplace API | Browser to `/api/backend/*`; the Next.js handler forwards to `API_BASE_URL`. |
| Authentication/session | BetterAuth through `/api/auth/*`. |
| Public and authenticated image upload | Next.js `/api/upload/image`, then ImgBB. |
| Private identity-document upload | Next.js `/api/upload/identity-document`, then Cloudinary. |
| Admin identity-document download | Next.js `/api/admin/seller-applications/[id]/document`, API metadata lookup, then short-lived Cloudinary download. |
| Stripe webhook | Stripe directly to Express `POST /payments/webhook`; the API parses the raw request body before JSON middleware. |

## Authentication flow

1. The browser session is managed by BetterAuth.
2. The BFF checks the session using BetterAuth.
3. For authenticated requests, the BFF fetches a BetterAuth JWT and sends `Authorization: Bearer <token>` to Express.
4. Express verifies the JWT against the BetterAuth JWKS endpoint.
5. Express reloads the user from MongoDB and refreshes role, seller status, and ban state before route authorization.

This refresh is intentional: administrative role, seller-approval, and ban changes should not rely on stale JWT role claims.

The BFF has an explicit public-route allowlist for catalog reads, listing detail, shop storefronts, payment webhook forwarding, and assistant chat. Other requests require a session. The Stripe webhook is normally configured to call the API directly; keep raw-body signature verification intact.

## API route groups

| Prefix | Main capabilities |
| --- | --- |
| `/categories` | Public active-category reads. |
| `/listings` | Public approved listings; seller listing management; admin moderation and featuring. |
| `/shops` | Public approved-seller storefronts with safe seller fields, rating summary, and approved listings. |
| `/seller-applications` | Applicant submission/status/document flow and admin review. |
| `/orders` | Buyer orders, seller sales, dashboard statistics, and order status transitions. |
| `/payments` | Buyer checkout initiation and signed Stripe webhook processing. |
| `/reviews` | Buyer review submission, public listing reviews, and admin moderation. |
| `/users` | Authenticated profile and wishlist operations. |
| `/admin` | Admin-only users, categories, listings, orders, payments, reviews, and analytics. |
| `/ai` | Public assistant chat grounded in approved listing data. |

See the server repository's `docs/architecture/api-reference.md` for method-level details and guards.

## Request and response behavior

- The BFF forwards query strings, content type, and Stripe signature headers.
- JSON request bodies are forwarded to Express; webhook bodies are forwarded as raw bytes.
- API errors use JSON with an `error` field. The BFF preserves upstream status and response content type.
- If Express cannot be reached, the BFF returns `502` with `Backend unavailable`.
- Public browser data helpers use `cache: "no-store"` for marketplace reads.
- `POST /ai/chat` accepts `{ message, history? }` and returns `{ reply, recommendations }`; recommendations contain approved listing data only.

## Cross-service configuration

| Variable | Owner | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Both | Shared MongoDB deployment. |
| `MONGODB_DB_NAME` | Both | Shared database name; defaults to `phirivo`. |
| `CLIENT_URL` | API | Allowed production CORS origin and BetterAuth JWKS base URL. |
| `API_BASE_URL` | Client server runtime | Express base URL used by the BFF and private-document route. |
| `NEXT_PUBLIC_API_BASE_URL` | Browser | Express base URL for public catalog reads. |
| `BETTER_AUTH_URL` | Client | BetterAuth base URL used by the client auth integration and BFF token request. |
| `STRIPE_SECRET_KEY` | API | Checkout session creation. |
| `STRIPE_WEBHOOK_SECRET` | API | Stripe signature verification. |
| `GEMINI_API_KEY` | API | Server-only key that enables assistant chat. |

Configure the same MongoDB URI and database name in both projects. Keep all service credentials in ignored environment files and never expose them through `NEXT_PUBLIC_` variables.
