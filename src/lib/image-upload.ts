const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);

export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const LISTING_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const SHOP_BANNER_MAX_BYTES = 3 * 1024 * 1024;

export type ImageUploadPurpose = "profile" | "listing" | "shop-banner";

export function validateImageFile(file: File, maxBytes: number) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return "Use a JPEG, PNG, or WebP image.";
    }
    if (file.size === 0 || file.size > maxBytes) {
        const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
        return `Image must be larger than 0 bytes and no larger than ${maxMb} MB.`;
    }
    return null;
}

export async function uploadImageFile(
    file: File,
    purpose: ImageUploadPurpose,
): Promise<string> {
    const body = new FormData();
    body.set("image", file);
    body.set("purpose", purpose);

    const response = await fetch("/api/upload/image", {
        method: "POST",
        body,
    });
    const result: unknown = await response.json().catch(() => null);
    const url =
        typeof result === "object" &&
        result !== null &&
        "url" in result &&
        typeof result.url === "string"
            ? result.url
            : null;
    if (!response.ok || !url) {
        const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
                ? result.error
                : "Image upload failed.";
        throw new Error(message);
    }
    return url;
}
