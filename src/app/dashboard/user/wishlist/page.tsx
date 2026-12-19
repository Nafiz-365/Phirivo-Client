"use client";

import { useQuery } from "@tanstack/react-query";
import { ListingCard } from "@/components/common/ListingCard";
import { ListingCardSkeleton } from "@/components/common/ListingCardSkeleton";
import { bffGet } from "@/lib/server-api";
import type { Listing } from "@/lib/listings";

export default function WishlistPage() {
    const wishlistQuery = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => bffGet<{ listings: Listing[] }>("/users/wishlist"),
    });

    return (
        <main className="space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">Wishlist</h1>
            {wishlistQuery.isLoading ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <ListingCardSkeleton key={index} />
                    ))}
                </div>
            ) : wishlistQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-destructive">
                    Could not load your wishlist.
                </div>
            ) : wishlistQuery.data?.listings.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {wishlistQuery.data.listings.map((listing) => (
                        <ListingCard key={listing._id} listing={listing} />
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                    Your saved listings will appear here.
                </div>
            )}
        </main>
    );
}
