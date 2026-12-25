<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Commands

- `npm run dev` — dev server on :3000. Data/auth flows need `../phirivo-server` on :8000 plus MongoDB; static pages still render without them.
- `npm run lint` — bare `eslint` over the repo (flat config, `eslint.config.mjs`).
- `npx tsc --noEmit` — typecheck; there is no `typecheck` script.
- `npm run build` — production build. Verify changes with `npm run lint` → `npx tsc --noEmit` → `npm run build`.

No test runner, formatter config, or CI workflows exist. Node 20+, npm only (`package-lock.json`).

## Shape

Single-package Next.js 16 App Router client, not a monorepo. Companion Express API lives in sibling `../phirivo-server` (:8000). `docs/architecture/` is mostly accurate, but stale on `/assistant` and the BFF shop allowlist (shops call Express directly).

- `src/proxy.ts` is the route guard. Next.js 16 renamed middleware to proxy: file exports `proxy`, there is no `middleware.ts`, matcher is `/dashboard/:path*`. Redirects `/dashboard` by role and gates admin/seller/pending/buyer routes; Express independently enforces every API permission. Hiding a nav link is not access control.
- `src/components/common/SiteChrome.tsx` wraps public pages in `<main>` and hides chrome on `/login`, `/register`, `/dashboard`, `/unauthorized`. Public pages must use a `<div>` root, never nest another `<main>`. Dashboards use `src/app/dashboard/layout.tsx` + `DashboardShell`.
- `src/app/api/backend/[...path]/route.ts` is the BFF: session check → `PUBLIC_ROUTES` allowlist (plus `GET /listings/:24hex` regex) → BetterAuth JWT from `BETTER_AUTH_URL/api/auth/token` → forward to `API_BASE_URL`. New public BFF paths must be added to `PUBLIC_ROUTES` or they return 401; keep webhook bodies raw and `stripe-signature` forwarded.
- `src/lib/server-api.ts` is the only file referencing `/api/backend`; authenticated pages use `bffGet` / `bffPost` / `bffPatch` / `bffDelete`. Public reads bypass the BFF and call `NEXT_PUBLIC_API_BASE_URL` directly from `src/lib/listings.ts`, `src/lib/shops.ts`, `src/lib/server-api.ts` (`fetchCategories`), plus inline homepage fetches.
- Route handlers: `/api/auth/[...all]` (BetterAuth), `/api/notifications/stream` (session + JWT SSE proxy to Express `/users/notifications/stream`), `/api/upload/image` (ImgBB), `/api/upload/identity-document` (private Cloudinary), `/api/admin/seller-applications/[id]/document` (admin-only delivery). Stripe webhooks normally go straight to Express.
- No `/assistant` page exists: `FloatingAssistant` mounts in `src/app/layout.tsx`, and `AssistantChat` posts via `bffPost("/ai/chat")` (public BFF allowlist). `docs/architecture/frontend.md` and `docs/ai-handoff/dashboard-navigation.md` still mention `/assistant` — stale, do not create it.
- `docs/ai-handoff/` records dashboard constraints; read before changing dashboard navigation or layouts. Role→route map: `docs/ai-handoff/dashboard-navigation.md`. Dashboard data queries stay in their owning page.
- Checkout is two calls in `ListingCheckoutDialog`: `POST /orders`, then `POST /payments/initiate`. If initiation fails, the pending order remains and retrying checkout gets `409`; order detail exposes a separate resume-payment button.
- `src/lib/auth.ts` hooks cover only `/sign-up/email` and `/sign-in/email`. Google auth skips banned-email precheck and `wantToSell` promotion; Express DB hydration still blocks banned/suspended users.

## Companion API (`../phirivo-server`)

- Express 4 + native MongoDB driver; routes own validation and DB access (no service layer). Auth verifies BetterAuth JWT via this app's JWKS, then reloads user from Mongo per request for authoritative `role`, `sellerStatus`, and ban state.
- BetterAuth and Express share the singular `user` collection (not `users`).
- Payment webhook requires raw body + `stripe-signature`; completion uses MongoDB `withTransaction`. Local Mongo must be a replica set or sharded cluster; standalone Mongo makes webhook return `500`. `../phirivo-server/docs/architecture/operations.md` is stale on rate limiting: `/ai/chat` has a limiter in `../phirivo-server/src/index.js`.
- Express 4 does not catch rejected async handlers. Existing unwrapped handlers in `src/routes/admin.js`, public `src/routes/reviews.js`, and parts of `src/routes/users.js` can reject unhandled; wrap async handlers.
- Known gap — seller visibility/moderation: public catalog/order routes ignore suspended/banned sellers while `/shops/:slug` filters them; listing edit/delete lack approved-seller guard and edits do not reset moderation state.
- Known gap — checkout/payments: no listing reservation; repeated payment initiation creates extra Stripe sessions; duplicate paid webhooks return `200`.
- Notification SSE uses in-process `EventEmitter` (single-instance only); client polls every 15s as fallback.

## Environment

- Template: `.env.example`. Local config lives in `.env` / `.env.local` (both gitignored; this checkout uses `.env`). Both apps must use the same `MONGODB_URI` and `MONGODB_DB_NAME`.
- Server-only secrets (`MONGODB_*`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `IMGBB_API_KEY`, `CLOUDINARY_*`) must never get a `NEXT_PUBLIC_` prefix. `API_BASE_URL` (server runtime) and `NEXT_PUBLIC_API_BASE_URL` (browser) both default to `http://localhost:8000`.
- `src/lib/auth.ts` throws at import when `MONGODB_URI` or `BETTER_AUTH_SECRET` is unset — populate `.env*` before dev/build.
- BetterAuth `session.cookieCache` is intentionally disabled; do not re-enable it. Role/sellerStatus changes must show immediately (e.g. newly approved seller leaving pending page).
- BetterAuth `additionalFields` with `input: true` are client-writable; keep `role`, `sellerStatus`, and `isBanned` `input: false`. `businessName`/`businessDescription` are currently `input: true` and not seller-gated in Express profile updates.

## Conventions

- Next.js 16: page/route `params`, `searchParams`, and `headers()` are async; existing files `await` them.
- Tailwind CSS 4 loads through the `@tailwindcss/turbopack` rule in `next.config.ts`; there is no `tailwind.config`. React Compiler is on (`reactCompiler: true`). Global tokens/typography live in `src/app/globals.css` and `src/app/layout.tsx` (Inter body, Space Grotesk via `font-display`).
- shadcn style is `base-nova` on Base UI (`@base-ui/react`), not Radix; primitives live in `src/components/ui/`. Use Base UI's `render={<Link />}` prop (plus `nativeButton={false}` on `Button`) instead of Radix `asChild`. Use semantic tokens from `src/app/globals.css` (`bg-primary`, `text-muted-foreground`, `border-border`); no hardcoded colors.
- Global navbar search is intentionally hidden only on `/browse` and `/categories`; keep it visible on other public pages, including the mobile menu.
- Query keys are mostly inline arrays; `src/lib/query-keys.ts` is only imported by `seller/pending`, so do not assume shared keys. Listing form schema: `src/lib/schemas/listing.ts` (API validates independently).

## Caveman block

<!-- caveman-begin -->
Respond terse like smart caveman. All technical substance stay. Only fluff die.

Rules:
- Answer first: Answer, then reason, then next step.
- Kill ceremony: No greeting, hedging, pleasantries, recap, or closer.
- Short word: "fix" not "implement a solution for".
- Articles optional, meaning never: Drop a/an/the when the sentence still reads in one pass.
- One idea per sentence: ASD-STE100 is the floor: 20 words max, active voice, imperative for instructions, one term per thing, pronoun only with an obvious referent.
- Payload verbatim: Code blocks unchanged.
- Tool runs: bounded status: No text between routine calls.
- User's language: Compress the style, not the language.
- Never perform caveman: No "caveman mode on", no "me think", no "Caveman:" prefix, no normal answer plus caveman copy.

Switch: /caveman (default), /ultracave (fragments, each fact once), /megacave (Classical Chinese 文言文)
Stop: "stop caveman" or "normal mode"

Auto-Clarity: plain prose for security warnings, irreversible actions, step order a fragment could scramble, user confused, questions you ask the user. Resume after.

Boundaries: code, comments, commits, PRs, docs written normal; existing comments kept unless asked.
Floor: code, commands, paths, numbers and error strings verbatim; never drop not/never/no/only.
<!-- caveman-end -->
