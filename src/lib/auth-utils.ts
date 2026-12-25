export type UserRole = "user" | "seller" | "admin";

export type RouteUser = {
    role?: string | null;
    sellerStatus?: string | null;
    isBanned?: boolean | null;
};

export type DashboardRouteRule =
    | { kind: "entry" }
    | { kind: "admin" }
    | { kind: "seller-unapproved" }
    | { kind: "seller-approved" }
    | { kind: "become-seller" }
    | { kind: "authenticated" }
    | { kind: "unknown" };

function normalizePath(pathname: string): string {
    const trimmed = pathname.replace(/\/+$/, "");
    return trimmed || "/";
}

function isPathOrChild(pathname: string, base: string): boolean {
    return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Where should a logged-in user land?
 *   admin          -> /dashboard/admin
 *   seller approved -> /dashboard/seller
 *   seller pending/rejected -> /dashboard/seller/pending
 *   user (and anyone else) -> /dashboard/user
 */
export function roleRedirectPath(user: {
    role?: string | null;
    sellerStatus?: string | null;
}): string {
    if (user.role === "admin") return "/dashboard/admin";
    if (user.role === "seller") {
        return user.sellerStatus === "approved"
            ? "/dashboard/seller"
            : "/dashboard/seller/pending";
    }
    return "/dashboard/user";
}

/** Login and registration are only for guests. */
export function isGuestOnlyAuthRoute(pathname: string): boolean {
    const path = normalizePath(pathname);
    return path === "/login" || path === "/register";
}

/**
 * Single source of truth for /dashboard/* access rules.
 * Used by the proxy guard; UI navigation mirrors the same roles.
 */
export function resolveDashboardRoute(pathname: string): DashboardRouteRule {
    const path = normalizePath(pathname);

    if (path === "/dashboard") return { kind: "entry" };
    if (isPathOrChild(path, "/dashboard/admin")) return { kind: "admin" };
    if (isPathOrChild(path, "/dashboard/seller/pending")) {
        return { kind: "seller-unapproved" };
    }
    if (isPathOrChild(path, "/dashboard/seller")) {
        return { kind: "seller-approved" };
    }
    if (path === "/dashboard/user/become-seller") {
        return { kind: "become-seller" };
    }
    if (isPathOrChild(path, "/dashboard/user")) {
        return { kind: "authenticated" };
    }
    return { kind: "unknown" };
}

/**
 * Admin and approved sellers have canonical profile pages.
 * Pending sellers keep the buyer profile page.
 */
export function getCanonicalProfileRedirect(
    user: RouteUser,
    pathname: string,
): string | null {
    if (normalizePath(pathname) !== "/dashboard/user/profile") return null;
    if (user.role === "admin") return "/dashboard/admin/profile";
    if (user.role === "seller" && user.sellerStatus === "approved") {
        return "/dashboard/seller/profile";
    }
    return null;
}
