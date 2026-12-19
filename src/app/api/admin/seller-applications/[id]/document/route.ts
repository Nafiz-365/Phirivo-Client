import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
    getCloudinaryClient,
    isCloudinaryConfigured,
} from "@/lib/cloudinary-server";

export const runtime = "nodejs";

const API_BASE = process.env.API_BASE_URL || "http://localhost:8000";
const BETTER_AUTH_URL =
    process.env.BETTER_AUTH_URL || "http://localhost:3000";
const documentReferenceSchema = z.object({
    provider: z.literal("cloudinary"),
    publicId: z.string().min(1).max(255),
    format: z.enum(["pdf", "jpg", "jpeg", "png", "webp"]),
    version: z.number().int().positive(),
    uploadedBy: z.string().min(1),
});
const contentTypes: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
};

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    if (session.user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (!isCloudinaryConfigured()) {
        return NextResponse.json(
            { error: "Private document storage is not configured." },
            { status: 503 },
        );
    }

    const { id } = await params;
    let tokenResponse: Response;
    try {
        tokenResponse = await fetch(`${BETTER_AUTH_URL}/api/auth/token`, {
            headers: { cookie: request.headers.get("cookie") || "" },
            cache: "no-store",
        });
    } catch {
        console.error("Could not retrieve admin API token for document access.");
        return NextResponse.json(
            { error: "Could not authorize document access." },
            { status: 502 },
        );
    }
    if (!tokenResponse.ok) {
        return NextResponse.json(
            { error: "Could not authorize document access." },
            { status: 401 },
        );
    }

    let tokenPayload: unknown;
    try {
        tokenPayload = await tokenResponse.json();
    } catch {
        console.error("Authentication API returned invalid token data.");
        return NextResponse.json(
            { error: "Could not authorize document access." },
            { status: 502 },
        );
    }
    const token =
        typeof tokenPayload === "object" &&
        tokenPayload !== null &&
        "token" in tokenPayload &&
        typeof tokenPayload.token === "string"
            ? tokenPayload.token
            : "";
    if (!token) {
        return NextResponse.json(
            { error: "Could not authorize document access." },
            { status: 401 },
        );
    }

    let referenceResponse: Response;
    try {
        referenceResponse = await fetch(
            `${API_BASE}/seller-applications/${encodeURIComponent(id)}/document`,
            {
                headers: { authorization: `Bearer ${token}` },
                cache: "no-store",
            },
        );
    } catch {
        console.error("Seller application API is unavailable for document access.");
        return NextResponse.json(
            { error: "Could not retrieve the identity document." },
            { status: 502 },
        );
    }
    if (!referenceResponse.ok) {
        return NextResponse.json(
            { error: "Could not retrieve the identity document." },
            { status: referenceResponse.status },
        );
    }

    let referencePayload: unknown;
    try {
        referencePayload = await referenceResponse.json();
    } catch {
        console.error("Seller application API returned invalid document metadata.");
        return NextResponse.json(
            { error: "Could not retrieve the identity document." },
            { status: 502 },
        );
    }
    const parsedReference = z
        .object({ reference: documentReferenceSchema })
        .safeParse(referencePayload);
    if (!parsedReference.success) {
        console.error("Seller application returned invalid document metadata.");
        return NextResponse.json(
            { error: "Could not retrieve the identity document." },
            { status: 502 },
        );
    }

    try {
        const cloudinary = getCloudinaryClient();
        const temporaryUrl = cloudinary.utils.private_download_url(
            parsedReference.data.reference.publicId,
            parsedReference.data.reference.format,
            {
                resource_type: "image",
                type: "authenticated",
                expires_at: Math.floor(Date.now() / 1000) + 60,
            },
        );
        const documentResponse = await fetch(temporaryUrl, {
            cache: "no-store",
        });
        if (!documentResponse.ok || !documentResponse.body) {
            console.error("Cloudinary could not deliver the authenticated document.");
            return NextResponse.json(
                { error: "Could not retrieve the identity document." },
                { status: 502 },
            );
        }

        return new NextResponse(documentResponse.body, {
            headers: {
                "Content-Type":
                    contentTypes[parsedReference.data.reference.format],
                "Content-Disposition": `inline; filename="seller-document.${parsedReference.data.reference.format}"`,
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
            },
        });
    } catch {
        console.error("Private identity document delivery failed.");
        return NextResponse.json(
            { error: "Could not retrieve the identity document." },
            { status: 502 },
        );
    }
}
