import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const API_BASE = process.env.API_BASE_URL || "http://localhost:8000";
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

export async function GET(request: NextRequest) {
    const session = await auth.api.getSession({
        headers: request.headers,
    });
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let jwt: string | undefined;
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
        console.error("Notification stream: failed to fetch JWT:", err);
    }

    if (!jwt) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const upstreamController = new AbortController();
    const handleAbort = () => upstreamController.abort();
    request.signal.addEventListener("abort", handleAbort, { once: true });

    let upstream: Response;
    try {
        upstream = await fetch(`${API_BASE}/users/notifications/stream`, {
            headers: {
                authorization: `Bearer ${jwt}`,
                accept: "text/event-stream",
            },
            cache: "no-store",
            signal: upstreamController.signal,
        });
    } catch (err) {
        request.signal.removeEventListener("abort", handleAbort);
        if (request.signal.aborted) {
            return new Response(null, { status: 499 });
        }
        console.error("Notification stream: upstream fetch failed:", err);
        return NextResponse.json(
            { error: "Backend unavailable" },
            { status: 502 },
        );
    }

    if (!upstream.ok || !upstream.body) {
        request.signal.removeEventListener("abort", handleAbort);
        const errorText = await upstream.text().catch(() => "");
        let message = "Failed to open notification stream";
        try {
            const parsed = JSON.parse(errorText) as { error?: string };
            if (parsed.error) message = parsed.error;
        } catch {
            // Non-JSON upstream error
        }
        return NextResponse.json(
            { error: message },
            { status: upstream.status || 502 },
        );
    }

    const reader = upstream.body.getReader();
    let cleanedUp = false;

    const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        request.signal.removeEventListener("abort", handleAbort);
        try {
            upstreamController.abort();
        } catch {
            // Ignore abort errors
        }
    };

    const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
            try {
                const { done, value } = await reader.read();
                if (done) {
                    cleanup();
                    controller.close();
                    return;
                }
                controller.enqueue(value);
            } catch (err) {
                cleanup();
                if (request.signal.aborted) {
                    try {
                        controller.close();
                    } catch {
                        // Stream may already be closed
                    }
                    return;
                }
                controller.error(err);
            }
        },
        cancel(reason) {
            cleanup();
            void reader.cancel(reason).catch(() => {});
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
        },
    });
}
