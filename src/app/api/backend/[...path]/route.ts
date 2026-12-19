import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

const API_BASE = process.env.API_BASE_URL || "http://localhost:8000";
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

// Public routes — don't require a session
const PUBLIC_ROUTES = new Set([
    "GET /categories",
    "GET /listings",
    "GET /listings/featured",
    "POST /payments/webhook",
    "POST /ai/chat",
]);

async function handleRequest(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> },
) {
    const { path } = await params;
    const apiPath = "/" + path.join("/");
    const method = request.method;

    const headerStore = await headers();
    const session = await auth.api.getSession({ headers: headerStore });
    const isListingDetail =
        method === "GET" && /^\/listings\/[0-9a-fA-F]{24}$/.test(apiPath);
    const isPublic =
        PUBLIC_ROUTES.has(`${method} ${apiPath}`) || isListingDetail;

    if (!session?.user && !isPublic) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch JWT from BetterAuth's /api/auth/token endpoint
    let jwt: string | undefined;
    if (session?.user) {
        try {
            const tokenRes = await fetch(`${BETTER_AUTH_URL}/api/auth/token`, {
                headers: {
                    cookie: request.headers.get("cookie") || "",
                },
                cache: "no-store",
            });
            if (tokenRes.ok) {
                const data = (await tokenRes.json()) as { token?: string };
                jwt = data.token;
            }
        } catch (err) {
            console.error("BFF: failed to fetch JWT:", err);
        }
    }

    const search = request.nextUrl.search;
    const targetUrl = `${API_BASE}${apiPath}${search}`;

    const forwardHeaders = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType) forwardHeaders.set("content-type", contentType);
    const stripeSignature = request.headers.get("stripe-signature");
    if (stripeSignature) {
        forwardHeaders.set("stripe-signature", stripeSignature);
    }
    if (jwt) forwardHeaders.set("authorization", `Bearer ${jwt}`);

    let body: BodyInit | undefined;
    if (method !== "GET" && method !== "HEAD") {
        body =
            method === "POST" &&
            apiPath === "/payments/webhook"
                ? await request.arrayBuffer()
                : await request.text();
    }

    try {
        const expressRes = await fetch(targetUrl, {
            method,
            headers: forwardHeaders,
            body,
            cache: "no-store",
        });

        const responseText = await expressRes.text();
        const responseHeaders = new Headers();
        const resContentType = expressRes.headers.get("content-type");
        if (resContentType) {
            responseHeaders.set("content-type", resContentType);
        }

        return new NextResponse(responseText, {
            status: expressRes.status,
            headers: responseHeaders,
        });
    } catch (err) {
        console.error("BFF: upstream fetch failed:", err);
        return NextResponse.json(
            { error: "Backend unavailable" },
            { status: 502 },
        );
    }
}

export {
    handleRequest as GET,
    handleRequest as POST,
    handleRequest as PATCH,
    handleRequest as PUT,
    handleRequest as DELETE,
};
