"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/common/ListingCard";
import { ListingCardSkeleton } from "@/components/common/ListingCardSkeleton";
import { bffDelete, bffGet } from "@/lib/server-api";
import type { Listing } from "@/lib/listings";

export default function WishlistPage() {
    const queryClient = useQueryClient();
    const wishlistQuery = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => bffGet<{ listings: Listing[] }>("/users/wishlist"),
    });
    const removeMutation = useMutation({
        mutationFn: (listingId: string) =>
            bffDelete<{ success: boolean }>(`/users/wishlist/${listingId}`),
        onSuccess: () => {
            toast.success("Removed from your wishlist.");
            void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
        },
        onError: (error: Error) => toast.error(error.message),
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
                        <div key={listing._id} className="space-y-3">
                            <ListingCard listing={listing} />
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                disabled={removeMutation.isPending}
                                onClick={() =>
                                    removeMutation.mutate(listing._id)
                                }
                            >
                                Remove from wishlist
                            </Button>
                        </div>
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
