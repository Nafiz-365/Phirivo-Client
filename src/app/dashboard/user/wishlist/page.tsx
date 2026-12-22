"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Heart, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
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
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">Saved items</p>
                    <h1 className="font-display text-3xl font-bold">Wishlist</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Keep listings together until you are ready to buy.
                    </p>
                </div>
                <Button
                    nativeButton={false}
                    render={<Link href="/browse" />}
                    className="w-full sm:w-auto"
                >
                    <Search aria-hidden="true" />
                    Browse listings
                </Button>
            </div>
            {wishlistQuery.isLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <ListingCardSkeleton key={index} />
                    ))}
                </div>
            ) : wishlistQuery.isError ? (
                <Card className="rounded-xl border-destructive/20">
                    <CardContent className="p-6 text-sm text-destructive">
                        Could not load your wishlist.
                    </CardContent>
                </Card>
            ) : wishlistQuery.data?.listings.length ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                    {wishlistQuery.data.listings.map((listing) => (
                        <div key={listing._id} className="space-y-2.5">
                            <ListingCard listing={listing} />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full rounded-xl"
                                disabled={removeMutation.isPending}
                                onClick={() =>
                                    removeMutation.mutate(listing._id)
                                }
                            >
                                Remove
                            </Button>
                        </div>
                    ))}
                </div>
            ) : (
                <Card className="rounded-xl border-dashed">
                    <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                            <Heart
                                aria-hidden="true"
                                className="size-5 text-muted-foreground"
                            />
                        </span>
                        <CardTitle className="mt-4 font-display text-xl">
                            Your wishlist is empty
                        </CardTitle>
                        <CardDescription className="mt-2 max-w-sm">
                            Save listings while browsing and return to them here.
                        </CardDescription>
                        <Button
                            nativeButton={false}
                            render={<Link href="/browse" />}
                            className="mt-5"
                        >
                            <Search aria-hidden="true" />
                            Explore listings
                        </Button>
                    </CardContent>
                </Card>
            )}
        </main>
    );
}
