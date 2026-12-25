# Dashboard navigation map

`DashboardShell` chooses navigation from the session user supplied by `useAuth()` in `src/context/AuthContext.tsx`.

## Role-specific links

All roles use the globally mounted `FloatingAssistant`; there is no `/assistant` page.

### Buyer (`user`)

| Label | Route |
| --- | --- |
| Overview | `/dashboard/user` |
| Orders | `/dashboard/user/orders` |
| Wishlist | `/dashboard/user/wishlist` |
| Reviews | `/dashboard/user/reviews` |
| Become a seller | `/dashboard/user/become-seller` |
| Profile | `/dashboard/user/profile` |

### Approved seller

| Label | Route |
| --- | --- |
| Overview | `/dashboard/seller` |
| My listings | `/dashboard/seller/listings` |
| Create listing | `/dashboard/seller/listings/create` |
| Sales | `/dashboard/seller/sales` |
| Purchases | `/dashboard/seller/purchases` |
| Seller profile | `/dashboard/seller/profile` |

The seller overview also has a primary **Create listing** button linking to `/dashboard/seller/listings/create`.

### Pending or rejected seller

| Label | Route |
| --- | --- |
| Application status | `/dashboard/seller/pending` |
| Update application | `/dashboard/user/become-seller` |
| Profile | `/dashboard/user/profile` |

### Admin

| Label | Route |
| --- | --- |
| Overview | `/dashboard/admin` |
| Users | `/dashboard/admin/users` |
| Seller applications | `/dashboard/admin/sellers` |
| Listings | `/dashboard/admin/listings` |
| Categories | `/dashboard/admin/categories` |
| Orders | `/dashboard/admin/orders` |
| Transactions | `/dashboard/admin/transactions` |
| Reviews | `/dashboard/admin/reviews` |
| Profile | `/dashboard/admin/profile` |

## Shell behavior

- Desktop sidebar is sticky and can collapse to icon-only mode.
- At smaller widths, a menu button opens the sidebar in a `Sheet`; selecting a route closes it.
- The top bar includes the current workspace label, marketplace link, account menu, profile link, and sign-out action.
- The brand link uses `roleRedirectPath()` to return the user to the correct dashboard entry point.
- Active navigation uses the longest matching route prefix. This keeps nested routes, such as listing creation, from highlighting a broader parent link.
- Collapsed navigation retains accessible labels and tooltips for icon-only links.

## Access control

`src/proxy.ts` remains the route access boundary. Rules live in
`src/lib/route-access.ts`:

- `/login` and `/register` are guest-only; signed-in users redirect to their dashboard.
- `/dashboard/admin/*` requires an admin.
- `/dashboard/seller/pending*` requires a seller who is not approved.
- Other `/dashboard/seller/*` routes require an approved seller.
- `/dashboard/user/become-seller` allows buyers and non-approved sellers; admins and approved sellers redirect to their workspace.
- `/dashboard/user/*` requires an authenticated user.
- `/dashboard/user/profile` redirects approved sellers to `/dashboard/seller/profile` and admins to `/dashboard/admin/profile`. Pending sellers keep the buyer profile.
- `/dashboard` redirects to the role-appropriate dashboard.
- Unknown `/dashboard/*` paths redirect to `/unauthorized`.

Do not treat role-specific menu visibility as authorization. Preserve proxy and backend checks when changing routes. Order detail buyer actions are hidden for non-buyers; the API still enforces ownership.

## Existing dashboard data sources

| Page | Query endpoint |
| --- | --- |
| Buyer overview | `/orders/mine/stats` |
| Approved-seller overview | `/orders/sales/stats` |
| Admin overview | `/admin/stats` |
| Seller application status | `/seller-applications/me` |

The shell does not fetch dashboard statistics. Keep each page's existing query, loading state, and error state in that page.
