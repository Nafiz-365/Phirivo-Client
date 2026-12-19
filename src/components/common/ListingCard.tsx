"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { bffPost } from "@/lib/server-api";
import type { Listing } from "@/lib/listings";

export function ListingCard({ listing }: { listing: Listing }) {
    const { isAuthenticated } = useAuth();
    const queryClient = useQueryClient();
    const saveMutation = useMutation({
        mutationFn: () =>
            bffPost<{ success: boolean }>("/users/wishlist", {
                listingId: listing._id,
            }),
        onSuccess: () => {
            toast.success("Saved to your wishlist.");
            void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });
    const image = listing.images?.[0] || "/file.svg";

    return (
        <article className="group overflow-hidden rounded-xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg">
            <Link
                href={`/listings/${listing._id}`}
                className="block aspect-[4/3] overflow-hidden bg-muted"
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={image}
                    alt={listing.title}
                    className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
            </Link>
            <div className="flex h-[15.5rem] flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">
                        {listing.category?.name || "Uncategorized"}
                    </Badge>
                    <Badge
                        variant="outline"
                        className="capitalize"
                    >
                        {listing.condition.replace("-", " ")}
                    </Badge>
                </div>
                <Link
                    href={`/listings/${listing._id}`}
                    className="mt-3 line-clamp-2 font-display text-lg font-bold leading-snug hover:text-brand"
                >
                    {listing.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                    {listing.description}
                </p>
                <div className="mt-auto flex items-end justify-between gap-3">
                    <div>
                        <p className="font-display text-xl font-bold text-brand">
                            {listing.price.toLocaleString("en-BD")} BDT
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3" />
                            {listing.location}
                        </p>
                    </div>
                    <div className="flex items-center gap-1">
                        {isAuthenticated ? (
                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label="Save to wishlist"
                                title="Save to wishlist"
                                disabled={saveMutation.isPending}
                                onClick={() => saveMutation.mutate()}
                            >
                                <Heart className="size-4" />
                            </Button>
                        ) : (
                            <Button
                                nativeButton={false}
                                size="icon"
                                variant="ghost"
                                aria-label="Sign in to save to wishlist"
                                title="Sign in to save"
                                render={<Link href="/login" />}
                            >
                                <Heart className="size-4" />
                            </Button>
                        )}
                        <Button
                            nativeButton={false}
                            size="sm"
                            variant="outline"
                            render={<Link href={`/listings/${listing._id}`} />}
                        >
                            View Details
                        </Button>
                    </div>
                </div>
            </div>
        </article>
    );
}
