import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_SHOP_BANNER_SIZE = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);
const imageHostResponseSchema = z.object({
    success: z.boolean(),
    data: z.object({ url: z.string().url() }).optional(),
});

export async function POST(request: NextRequest) {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { error: "Image uploads are not configured." },
            { status: 503 },
        );
    }

    let formData: FormData;
    try {
        formData = await request.formData();
    } catch (error) {
        console.error("Image upload form parsing failed:", error);
        return NextResponse.json({ error: "Invalid upload form." }, { status: 400 });
    }

    const image = formData.get("image");
    const purpose = formData.get("purpose");
    if (!(image instanceof File)) {
        return NextResponse.json({ error: "An image file is required." }, { status: 400 });
    }
    if (
        purpose !== "profile" &&
        purpose !== "listing" &&
        purpose !== "shop-banner"
    ) {
        return NextResponse.json({ error: "Invalid image purpose." }, { status: 400 });
    }
    if (
        (purpose === "listing" || purpose === "shop-banner") &&
        (session.user.role !== "seller" || session.user.sellerStatus !== "approved")
    ) {
        return NextResponse.json(
            {
                error:
                    purpose === "shop-banner"
                        ? "Only approved sellers can upload shop banners."
                        : "Only approved sellers can upload listing images.",
            },
            { status: 403 },
        );
    }
    if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
        return NextResponse.json(
            { error: "Use a JPEG, PNG, or WebP image." },
            { status: 400 },
        );
    }
    const maxSize =
        purpose === "shop-banner" ? MAX_SHOP_BANNER_SIZE : MAX_IMAGE_SIZE;
    if (image.size === 0 || image.size > maxSize) {
        return NextResponse.json(
            {
                error:
                    purpose === "shop-banner"
                        ? "Banner must be larger than 0 bytes and no larger than 3 MB."
                        : "Image must be larger than 0 bytes and no larger than 5 MB.",
            },
            { status: 413 },
        );
    }

    const uploadData = new FormData();
    uploadData.set("image", image);

    let providerResponse: Response;
    try {
        providerResponse = await fetch(
            `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
            { method: "POST", body: uploadData },
        );
    } catch (error) {
        console.error("Image host request failed:", error);
        return NextResponse.json(
            { error: "Image host is unavailable. Try again later." },
            { status: 502 },
        );
    }

    let providerPayload: unknown;
    try {
        providerPayload = await providerResponse.json();
    } catch (error) {
        console.error("Image host returned invalid JSON:", error);
        return NextResponse.json(
            { error: "Image host returned an invalid response." },
            { status: 502 },
        );
    }

    const parsedResponse = imageHostResponseSchema.safeParse(providerPayload);
    if (!providerResponse.ok || !parsedResponse.success || !parsedResponse.data.success || !parsedResponse.data.data?.url) {
        console.error("Image host rejected an image upload.", {
            status: providerResponse.status,
        });
        return NextResponse.json(
            { error: "Image upload failed. Try another image." },
            { status: 502 },
        );
    }

    return NextResponse.json({ url: parsedResponse.data.data.url });
}
