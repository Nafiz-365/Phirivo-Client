# Dashboard UI handoff

This folder documents the shared dashboard shell and the dashboard work already completed. Read this before changing navigation, dashboard layouts, or role-specific dashboard entry points.

## Implementation summary

Dashboard pages now share a responsive shell with role-aware navigation, a collapsible desktop sidebar, a mobile navigation drawer, and a top bar with account actions. The shell uses the repository's existing local UI primitives; it does not add a separate sidebar package.

The change preserves existing dashboard data queries and role authorization. It removes overview shortcut grids that duplicated the sidebar and keeps a prominent create-listing action on the approved-seller overview.

## Key files

| File | Responsibility |
| --- | --- |
| `src/app/dashboard/layout.tsx` | Wraps dashboard routes with the shared shell. |
| `src/components/dashboard/DashboardShell.tsx` | Owns role-specific navigation, responsive sidebar, top bar, profile links, and sign-out. |
| `src/context/AuthContext.tsx` | Supplies the current session user, role, seller status, and logout action. |
| `src/lib/auth-utils.ts` | Provides `roleRedirectPath` for role-specific dashboard destinations. |
| `src/proxy.ts` | Enforces authentication and role access for dashboard routes. |
| `src/components/common/SiteChrome.tsx` | Hides the public navbar and footer on dashboard routes. |

For exact role-to-link mappings, see [dashboard-navigation.md](./dashboard-navigation.md).

## Dashboard page behavior

- Buyer overview keeps order, spending, wishlist, recent-order, and review data.
- Approved-seller overview keeps listing, order, revenue, shipment, and recent-order data. Its primary action links to listing creation.
- Admin overview keeps platform metrics and analytics.
- Pending or rejected seller application page keeps its status and refresh behavior, but no longer renders a second header or sign-out control.
- Existing query endpoints and dashboard authorization were not changed as part of the shell work.

## Design and implementation constraints

- Follow the Phirivo design tokens in `src/app/globals.css`; avoid hardcoded colors.
- Reuse existing primitives in `src/components/ui/`, including `Button`, `Sheet`, `Avatar`, and dropdown-menu components.
- Keep authorization in `src/proxy.ts` and the backend. Hiding a link in the shell is not access control.
- Keep dashboard data fetching and error states in the owning route page unless a requested change requires a different owner.
- Add navigation only for routes that exist or are being added in the same change.

## Verification status

The implementation passed `npm run lint`, `npm run build`, and `git diff --check`.

An authenticated browser visual check was not completed. Validate mobile and desktop layouts with buyer, approved-seller, pending-seller, and admin sessions when those sessions are available.
