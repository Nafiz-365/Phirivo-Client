import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
    getCloudinaryClient,
    isCloudinaryConfigured,
} from "@/lib/cloudinary-server";

export const runtime = "nodejs";

const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;
const ALLOWED_DOCUMENT_TYPES = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
]);
const documentUploadResponseSchema = z.object({
    public_id: z.string().min(1),
    version: z.number().int().positive(),
    format: z.enum(["pdf", "jpg", "jpeg", "png", "webp"]),
    resource_type: z.literal("image"),
});

function getCloudinaryErrorMessage(error: unknown) {
    if (typeof error !== "object" || error === null) return "";
    if (
        "message" in error &&
        typeof error.message === "string"
    ) {
        return error.message;
    }
    if (
        "error" in error &&
        typeof error.error === "object" &&
        error.error !== null &&
        "message" in error.error &&
        typeof error.error.message === "string"
    ) {
        return error.error.message;
    }
    return "";
}

export async function POST(request: NextRequest) {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    if (!isCloudinaryConfigured()) {
        return NextResponse.json(
            { error: "Private document uploads are not configured." },
            { status: 503 },
        );
    }

    let formData: FormData;
    try {
        formData = await request.formData();
    } catch (error) {
        console.error("Identity document form parsing failed:", error);
        return NextResponse.json({ error: "Invalid upload form." }, { status: 400 });
    }

    const document = formData.get("document");
    if (!(document instanceof File)) {
        return NextResponse.json(
            { error: "An identity document is required." },
            { status: 400 },
        );
    }
    if (!ALLOWED_DOCUMENT_TYPES.has(document.type)) {
        return NextResponse.json(
            { error: "Use a PDF, JPEG, PNG, or WebP document." },
            { status: 400 },
        );
    }
    if (document.size === 0 || document.size > MAX_DOCUMENT_SIZE) {
        return NextResponse.json(
            { error: "Document must be larger than 0 bytes and no larger than 10 MB." },
            { status: 413 },
        );
    }

    try {
        const cloudinary = getCloudinaryClient();
        const dataUri = `data:${document.type};base64,${Buffer.from(
            await document.arrayBuffer(),
        ).toString("base64")}`;
        const uploadResult = await cloudinary.uploader.upload(dataUri, {
            public_id: `phirivo_identity_${randomUUID()}`,
            resource_type: "image",
            type: "authenticated",
            access_mode: "authenticated",
            allowed_formats: ["pdf", "jpg", "jpeg", "png", "webp"],
            overwrite: false,
            use_filename: false,
        });
        const parsedResult = documentUploadResponseSchema.safeParse(uploadResult);
        if (!parsedResult.success) {
            console.error("Cloudinary returned incomplete identity document metadata.");
            return NextResponse.json(
                { error: "Private document storage returned an invalid response." },
                { status: 502 },
            );
        }

        const reference = JSON.stringify({
            provider: "cloudinary",
            publicId: parsedResult.data.public_id,
            format: parsedResult.data.format,
            version: parsedResult.data.version,
            uploadedBy: session.user.id,
        });
        return NextResponse.json({ reference });
    } catch (error) {
        const cloudinaryMessage = getCloudinaryErrorMessage(error);
        if (cloudinaryMessage.includes("Invalid cloud_name")) {
            return NextResponse.json(
                {
                    error:
                        "Cloudinary cloud name is invalid. Check CLOUDINARY_CLOUD_NAME.",
                },
                { status: 502 },
            );
        }
        console.error("Cloudinary identity document upload failed:", error);
        return NextResponse.json(
            { error: "Could not store the identity document securely." },
            { status: 502 },
        );
    }
}
