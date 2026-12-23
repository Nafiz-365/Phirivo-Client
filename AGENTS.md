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

- `npm run dev` — dev server on :3000. Needs `../phirivo-server` running (:8000) plus MongoDB for data; static pages work without them.
- `npm run lint` — eslint over the whole repo (flat config, `eslint.config.mjs`).
- `npx tsc --noEmit` — typecheck; there is no `typecheck` script.
- `npm run build` — production build.

No test runner and no CI workflows exist. Verify changes locally: `npm run lint` → `npx tsc --noEmit` → `npm run build`. All three pass on a clean tree. Node 20+, npm only (`package-lock.json`).

## Shape

Single-package Next.js 16 App Router client, not a monorepo. Companion Express API lives in the sibling directory `../phirivo-server` (:8000). `docs/architecture/` is accurate except its stale `/assistant` route entries — read it before touching auth, routing, or API integration.

- `src/proxy.ts` is the route guard. Next.js 16 renamed middleware to proxy: the file exports `proxy`, not `middleware`, and there is no `middleware.ts`. It protects `/dashboard/*` only; Express independently enforces every API permission. Hiding a nav link is not access control.
- `src/app/api/backend/[...path]/route.ts` is the BFF for authenticated API calls: session check → public-route allowlist → BetterAuth JWT → forward to `API_BASE_URL`. A new public API path must be added to `PUBLIC_ROUTES` there or it returns 401.
- Authenticated pages reach the BFF only through `bffGet` / `bffPost` / `bffPatch` / `bffDelete` in `src/lib/server-api.ts` — no other file references `/api/backend`.
- Public catalog reads bypass the BFF: browser calls `NEXT_PUBLIC_API_BASE_URL` directly from `src/lib/listings.ts` / `src/lib/server-api.ts` (also inline fetches, e.g. homepage testimonials in `src/app/page.tsx`).
- Route handlers: `/api/auth/[...all]` (BetterAuth), `/api/upload/image` (ImgBB), `/api/upload/identity-document` (Cloudinary), `/api/admin/seller-applications/[id]/document`. Stripe webhooks go straight to Express — keep `stripe-signature` forwarding and raw-body handling intact.
- No `/assistant` page exists: the assistant is `FloatingAssistant` mounted in `src/app/layout.tsx`, posting to the public `POST /ai/chat`. `docs/architecture/frontend.md` and `docs/ai-handoff/dashboard-navigation.md` still list an `/assistant` route — stale, do not create it.
- Dashboard pages share `src/app/dashboard/layout.tsx` + `src/components/dashboard/DashboardShell.tsx`. Role→route map: `docs/ai-handoff/dashboard-navigation.md`. Dashboard data queries stay in their owning page.

## Environment

- Template: `.env.example`. Local config lives in `.env` / `.env.local` (both gitignored). Both apps must use the same `MONGODB_URI` and `MONGODB_DB_NAME`.
- Server-only secrets (`MONGODB_*`, `BETTER_AUTH_SECRET`, `IMGBB_API_KEY`, `CLOUDINARY_*`) must never get a `NEXT_PUBLIC_` prefix. `API_BASE_URL` (server runtime) and `NEXT_PUBLIC_API_BASE_URL` (browser) both default to `http://localhost:8000`.
- `src/lib/auth.ts` throws at import when `MONGODB_URI` or `BETTER_AUTH_SECRET` is unset — populate `.env*` before running dev or build.

## Conventions

- Path alias `@/*` → `./src/*`.
- Tailwind CSS 4 loads through the `@tailwindcss/turbopack` rule in `next.config.ts`; there is no `tailwind.config`. React Compiler is on (`reactCompiler: true`).
- shadcn style is `base-nova` on Base UI (not Radix); primitives live in `src/components/ui/`. Use semantic tokens from `src/app/globals.css` (`bg-primary`, `text-muted-foreground`, `border-border`); no hardcoded colors.
- Query keys: `src/lib/query-keys.ts` exists but only `seller/pending` imports it; most pages use inline arrays. Listing form schema: `src/lib/schemas/listing.ts` (API validates independently).
- `docs/ai-handoff/` records completed dashboard work and its constraints — read it before changing dashboard navigation or layouts.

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
