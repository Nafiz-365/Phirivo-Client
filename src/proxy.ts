import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import {
    getCanonicalProfileRedirect,
    isGuestOnlyAuthRoute,
    resolveDashboardRoute,
    roleRedirectPath,
} from "@/lib/auth-utils";

/**
 * Route protection.
 * - /login, /register         → guests only (signed-in users go to dashboard)
 * - /dashboard                → redirect to role-appropriate dashboard
 * - /dashboard/admin*         → admin only
 * - /dashboard/seller/pending → seller with pending or rejected status
 * - /dashboard/seller*        → seller with approved status
 * - /dashboard/user/become-seller → buyers and non-approved sellers
 * - /dashboard/user*          → any authenticated user (buyer capability)
 * - unknown /dashboard paths  → /unauthorized (deny by default)
 *
 * This guard is UX only. Express independently enforces every API permission.
 */

type SessionUser = {
    role?: string | null;
    sellerStatus?: string | null;
    isBanned?: boolean | null;
};

function redirectToLogin(request: NextRequest, pathname: string) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
}

function redirectToUnauthorized(request: NextRequest) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    let session: { user?: SessionUser } | null = null;
    try {
        session = await auth.api.getSession({ headers: request.headers });
    } catch {
        session = null;
    }

    const user = session?.user;

    // Guest-only pages: signed-in users should not see login/register.
    if (isGuestOnlyAuthRoute(pathname)) {
        if (!user) return NextResponse.next();
        if (user.isBanned) {
            const url = new URL("/", request.url);
            url.searchParams.set("banned", "1");
            return NextResponse.redirect(url);
        }
        return NextResponse.redirect(new URL(roleRedirectPath(user), request.url));
    }

    if (!user) {
        return redirectToLogin(request, pathname);
    }

    // Banned users are bounced to home.
    if (user.isBanned) {
        const url = new URL("/", request.url);
        url.searchParams.set("banned", "1");
        return NextResponse.redirect(url);
    }

    const rule = resolveDashboardRoute(pathname);
    switch (rule.kind) {
        case "entry":
            return NextResponse.redirect(
                new URL(roleRedirectPath(user), request.url),
            );
        case "admin":
            if (user.role !== "admin") return redirectToUnauthorized(request);
            return NextResponse.next();
        case "seller-unapproved":
            if (user.role !== "seller") return redirectToUnauthorized(request);
            if (user.sellerStatus === "approved") {
                return NextResponse.redirect(
                    new URL("/dashboard/seller", request.url),
                );
            }
            return NextResponse.next();
        case "seller-approved":
            if (user.role !== "seller") return redirectToUnauthorized(request);
            if (user.sellerStatus !== "approved") {
                return NextResponse.redirect(
                    new URL("/dashboard/seller/pending", request.url),
                );
            }
            return NextResponse.next();
        case "become-seller":
            if (user.role === "admin") {
                return NextResponse.redirect(
                    new URL("/dashboard/admin", request.url),
                );
            }
            if (user.role === "seller" && user.sellerStatus === "approved") {
                return NextResponse.redirect(
                    new URL("/dashboard/seller", request.url),
                );
            }
            return NextResponse.next();
        case "authenticated": {
            const profileRedirect = getCanonicalProfileRedirect(user, pathname);
            if (profileRedirect) {
                return NextResponse.redirect(new URL(profileRedirect, request.url));
            }
            return NextResponse.next();
        }
        case "unknown":
        default:
            return redirectToUnauthorized(request);
    }
}

export const config = {
    matcher: ["/dashboard/:path*", "/login", "/register"],
};
