# Frontend architecture

## Stack

- Next.js 16 App Router, React 19, and TypeScript 5.
- Tailwind CSS 4 with local shadcn-style components backed by Base UI.
- TanStack Query for client-side server state.
- BetterAuth React client for session state.
- Zod for shared input validation.
- Lucide React for icons and Sonner for notifications.

The project is private and uses npm. Its package scripts are `dev`, `build`, `start`, and `lint`.

## Route map

### Public and account pages

| Route | Purpose |
| --- | --- |
| `/` | Marketplace landing page, featured listings, categories, and onboarding. |
| `/browse` | Search and filter approved listings. |
| `/categories` | Category browsing. |
| `/listings/[id]` | Listing details, seller shop card, and related listings. |
| `/shops/[slug]` | Public seller storefront with banner, rating summary, and approved listings. Old seller slugs permanently redirect to the current slug. |
| `/assistant` | Phirivo AI assistant UI. |
| `/about`, `/contact`, `/privacy`, `/terms` | Informational and policy pages. |
| `/login`, `/register` | Authentication entry points. |
| `/unauthorized` | Route-access denial page. |

### Dashboard pages

The dashboard route group is wrapped by `src/app/dashboard/layout.tsx` and `src/components/dashboard/DashboardShell.tsx`.

- Buyer: overview, orders, order details, wishlist, reviews, profile, and seller application.
- Seller: overview, listing management, listing creation/editing, sales, purchases, and seller profile with storefront banner and shop promotion tools.
- Pending/rejected seller: application status.
- Admin: overview and user, seller, listing, category, order, transaction, and review sections.

`src/proxy.ts` enforces page access and role-appropriate redirects. Express repeats authorization checks for API operations.

### Route handlers

| Route handler | Responsibility |
| --- | --- |
| `/api/auth/[...all]` | BetterAuth Next.js adapter. |
| `/api/backend/[...path]` | Auth-aware BFF proxy to Express. |
| `/api/upload/image` | Authenticated ImgBB profile, listing, and approved-seller shop banner upload. |
| `/api/upload/identity-document` | Authenticated private Cloudinary upload. |
| `/api/admin/seller-applications/[id]/document` | Admin-only private document delivery. |

## Application composition

`src/app/layout.tsx` loads Inter and Space Grotesk, metadata, global styles, providers, authentication context, public site chrome, notifications, and the loader.

`src/app/providers.tsx` creates one TanStack Query client per mounted provider. Defaults use a 30-second stale time, five-minute garbage-collection time, one retry, and refetch-on-window-focus.

`src/components/common/SiteChrome.tsx` displays the public navbar and footer outside login, registration, dashboard, and unauthorized routes. Dashboard routes use their own shell.

## Authentication

`src/lib/auth.ts` configures BetterAuth with the MongoDB adapter, email/password, optional Google sign-in, JWT plugin, additional user fields, and signup hooks. The frontend auth context normalizes the current session user and exposes `logout`.

The session user carries role and seller status. `src/proxy.ts` protects dashboard routes and redirects `/dashboard` to a role-appropriate destination. The server remains authoritative for API permissions.

## Data access

- `src/lib/listings.ts` calls public category/listing endpoints using `NEXT_PUBLIC_API_BASE_URL`.
- `src/lib/shops.ts` calls the public `/shops/:slug` endpoint for storefronts and listing-detail seller sections.
- `src/lib/server-api.ts` exposes browser helpers for the `/api/backend` proxy and direct public category reads.
- Dashboard pages use TanStack Query and backend endpoints; query keys are maintained in `src/lib/query-keys.ts` where shared.
- Listing form validation is defined in `src/lib/schemas/listing.ts`; the API validates incoming data independently.

The BFF sends authenticated requests to `API_BASE_URL`, obtains a BetterAuth token from the client auth endpoint, and forwards it as a bearer token. See [client/API integration](./client-server-contract.md).

## Uploads

- Public profile, listing, and shop banner images use `IMGBB_API_KEY`. The upload route requires a session, restricts MIME types and size, and permits listing and shop banner uploads only for approved sellers. Shop banners are limited to 3 MB.
- Seller identity documents use Cloudinary authenticated storage. The API stores a validated reference, not a public document URL. Admin document reads require an admin session and use a short-lived private download URL.
- Keep ImgBB and Cloudinary credentials server-only. Never prefix these secrets with `NEXT_PUBLIC_`.

## UI system

Global tokens and typography live in `src/app/globals.css` and `src/app/layout.tsx`. The brand uses warm off-white surfaces, forest green primary, coral accent, Inter body text, and Space Grotesk headings. Use semantic tokens such as `bg-primary`, `text-muted-foreground`, and `border-border` rather than hardcoded colors.

Reusable UI components live in `src/components/ui/`; shared marketplace components live in `src/components/common/`; dashboard navigation is owned by `src/components/dashboard/`.

## Client configuration

Required or commonly used variables are documented in `.env.example`:

- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`
- `MONGODB_URI`, `MONGODB_DB_NAME`
- `API_BASE_URL`, `NEXT_PUBLIC_API_BASE_URL`
- Optional `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Optional `IMGBB_API_KEY`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for private documents

Use `.env.local` or `.env` for local client configuration. Do not commit credentials.
