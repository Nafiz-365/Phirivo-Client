import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

/**
 * Route protection for /dashboard/*.
 * - /dashboard/admin         → admin only
 * - /dashboard/seller/pending → seller with pending or rejected status
 * - /dashboard/seller/*       → seller with approved status
 * - /dashboard/user/*         → any authenticated user (buyers, sellers, admins
 *                                all have buyer capability)
 * - /dashboard                → redirect to role-appropriate dashboard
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

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    let session: { user?: SessionUser } | null = null;
    try {
        session = await auth.api.getSession({ headers: request.headers });
    } catch {
        session = null;
    }

    const user = session?.user;

    if (!user) {
        return redirectToLogin(request, pathname);
    }

    // Banned users are bounced to home
    if (user.isBanned) {
        const url = new URL("/", request.url);
        url.searchParams.set("banned", "1");
        return NextResponse.redirect(url);
    }

    // /dashboard root → role-appropriate dashboard
    if (pathname === "/dashboard" || pathname === "/dashboard/") {
        if (user.role === "admin") {
            return NextResponse.redirect(
                new URL("/dashboard/admin", request.url),
            );
        }
        if (user.role === "seller") {
            if (user.sellerStatus === "approved") {
                return NextResponse.redirect(
                    new URL("/dashboard/seller", request.url),
                );
            }
            return NextResponse.redirect(
                new URL("/dashboard/seller/pending", request.url),
            );
        }
        return NextResponse.redirect(new URL("/dashboard/user", request.url));
    }

    // Admin routes
    if (pathname.startsWith("/dashboard/admin")) {
        if (user.role !== "admin") {
            return NextResponse.redirect(new URL("/unauthorized", request.url));
        }
        return NextResponse.next();
    }

    // Pending seller page
    if (pathname.startsWith("/dashboard/seller/pending")) {
        if (user.role !== "seller") {
            return NextResponse.redirect(new URL("/unauthorized", request.url));
        }
        // Approved sellers should not see the pending page
        if (user.sellerStatus === "approved") {
            return NextResponse.redirect(
                new URL("/dashboard/seller", request.url),
            );
        }
        return NextResponse.next();
    }

    // Seller-only routes (active dashboard, listings, sales, etc.)
    if (pathname.startsWith("/dashboard/seller")) {
        if (user.role !== "seller") {
            return NextResponse.redirect(new URL("/unauthorized", request.url));
        }
        if (user.sellerStatus !== "approved") {
            return NextResponse.redirect(
                new URL("/dashboard/seller/pending", request.url),
            );
        }
        return NextResponse.next();
    }

    // Canonical profile route per role
    if (
        pathname === "/dashboard/user/profile" ||
        pathname === "/dashboard/user/profile/"
    ) {
        if (user.role === "admin") {
            return NextResponse.redirect(
                new URL("/dashboard/admin/profile", request.url),
            );
        }
        if (user.role === "seller" && user.sellerStatus === "approved") {
            return NextResponse.redirect(
                new URL("/dashboard/seller/profile", request.url),
            );
        }
    }

    // User routes — any authenticated user (buyer capability)
    if (pathname.startsWith("/dashboard/user")) {
        return NextResponse.next();
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*"],
};
