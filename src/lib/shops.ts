import type { Listing } from "./listings";

const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export interface PublicShop {
    _id: string;
    name?: string | null;
    businessName?: string | null;
    businessDescription?: string | null;
    image?: string | null;
    shopBanner?: string | null;
    shopTagline?: string | null;
    shopSlug?: string | null;
    shopLocation?: string | null;
    createdAt?: string | null;
    rating: {
        average: number | null;
        count: number;
    };
}

export interface ShopResponse {
    shop: PublicShop;
    listings: Listing[];
    total: number;
    page: number;
    totalPages: number;
}

export class ShopNotFoundError extends Error {
    constructor() {
        super("Shop not found");
        this.name = "ShopNotFoundError";
    }
}

export async function fetchShop(
    slug: string,
    opts?: { page?: number; limit?: number },
): Promise<ShopResponse> {
    const params = new URLSearchParams();
    if (opts?.page) params.set("page", String(opts.page));
    if (opts?.limit) params.set("limit", String(opts.limit));
    const query = params.toString();
    const response = await fetch(
        `${API_BASE}/shops/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`,
        { cache: "no-store" },
    );
    if (response.status === 404) {
        throw new ShopNotFoundError();
    }
    if (!response.ok) {
        throw new Error("Failed to fetch shop");
    }
    return (await response.json()) as ShopResponse;
}
