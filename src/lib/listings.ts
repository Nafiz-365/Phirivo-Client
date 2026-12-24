export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus =
    | "pending"
    | "approved"
    | "rejected"
    | "sold"
    | "active";

export interface ListingCategory {
    _id: string;
    name: string;
    description?: string;
    image?: string;
    isActive?: boolean;
}

export interface ListingSeller {
    _id: string;
    name?: string;
    businessName?: string;
    image?: string | null;
    businessDescription?: string;
    shopBanner?: string | null;
    shopTagline?: string | null;
    shopSlug?: string | null;
    shopLocation?: string | null;
    createdAt?: string | null;
}

export interface Listing {
    _id: string;
    title: string;
    description: string;
    images: string[];
    price: number;
    categoryId: string;
    condition: ListingCondition;
    location: string;
    sellerId: string;
    status: ListingStatus;
    isFeatured: boolean;
    views: number;
    createdAt: string;
    updatedAt: string;
    category?: ListingCategory;
    seller?: ListingSeller;
}

export interface ListingReview {
    _id: string;
    orderId?: string;
    reviewerId?: string;
    sellerId?: string;
    listingId?: string;
    rating: number;
    comment: string;
    createdAt: string;
}

export interface ListingListResponse {
    listings: Listing[];
    total: number;
    page: number;
    totalPages: number;
}

const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function fetchListings(
    params: URLSearchParams,
): Promise<ListingListResponse> {
    const response = await fetch(`${API_BASE}/listings?${params.toString()}`, {
        cache: "no-store",
    });
    if (!response.ok) {
        throw new Error("Failed to fetch listings");
    }
    return (await response.json()) as ListingListResponse;
}

export async function fetchFeaturedListings(
    limit = 8,
): Promise<{ listings: Listing[] }> {
    const response = await fetch(
        `${API_BASE}/listings/featured?limit=${limit}`,
        { cache: "no-store" },
    );
    if (!response.ok) {
        throw new Error("Failed to fetch featured listings");
    }
    return (await response.json()) as { listings: Listing[] };
}

export async function fetchListing(id: string): Promise<Listing> {
    const response = await fetch(`${API_BASE}/listings/${id}`, {
        cache: "no-store",
    });
    if (!response.ok) {
        throw new Error("Listing not found");
    }
    const data = (await response.json()) as { listing: Listing };
    return data.listing;
}

export async function fetchListingReviews(
    id: string,
): Promise<ListingReview[]> {
    const response = await fetch(
        `${API_BASE}/reviews/listing/${encodeURIComponent(id)}`,
        { cache: "no-store" },
    );
    if (!response.ok) {
        throw new Error("Failed to fetch listing reviews");
    }
    const data = (await response.json()) as { reviews?: ListingReview[] };
    return data.reviews ?? [];
}
