export type UserRole = "user" | "seller" | "admin";

/**
 * Where should a logged-in user land?
 *   admin          → /dashboard/admin
 *   seller approved → /dashboard/seller
 *   seller pending  → /dashboard/seller/pending
 *   user (and anyone else) → /dashboard/user
 */
export function roleRedirectPath(user: {
    role?: string;
    sellerStatus?: string;
}): string {
    if (user.role === "admin") return "/dashboard/admin";
    if (user.role === "seller") {
        return user.sellerStatus === "approved"
            ? "/dashboard/seller"
            : "/dashboard/seller/pending";
    }
    return "/dashboard/user";
}
