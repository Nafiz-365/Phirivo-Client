"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Heart, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { bffDelete, bffGet, bffPost } from "@/lib/server-api";
import type { Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

interface WishlistResponse {
    listings: Listing[];
}

export function ListingCard({ listing }: { listing: Listing }) {
    const { isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    const wishlistQuery = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => bffGet<WishlistResponse>("/users/wishlist"),
        enabled: isAuthenticated,
        staleTime: 60_000,
    });

    const isSaved = Boolean(
        isAuthenticated &&
            wishlistQuery.data?.listings?.some(
                (item) => item._id === listing._id,
            ),
    );

    const toggleWishlist = useMutation({
        mutationFn: async (currentlySaved: boolean) => {
            if (currentlySaved) {
                return bffDelete<{ success: boolean }>(
                    `/users/wishlist/${listing._id}`,
                );
            }
            return bffPost<{ success: boolean }>("/users/wishlist", {
                listingId: listing._id,
            });
        },
        onMutate: async (currentlySaved: boolean) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist"] });
            const previous =
                queryClient.getQueryData<WishlistResponse>(["wishlist"]);

            queryClient.setQueryData<WishlistResponse>(["wishlist"], (old) => {
                const current = old?.listings ?? [];
                if (currentlySaved) {
                    return {
                        listings: current.filter(
                            (item) => item._id !== listing._id,
                        ),
                    };
                }
                if (current.some((item) => item._id === listing._id)) {
                    return { listings: current };
                }
                return { listings: [listing, ...current] };
            });

            return { previous };
        },
        onSuccess: (_data, currentlySaved) => {
            toast.success(
                currentlySaved
                    ? "Removed from wishlist."
                    : "Saved to your wishlist.",
            );
        },
        onError: (error: Error, _currentlySaved, context) => {
            if (context?.previous) {
                queryClient.setQueryData(["wishlist"], context.previous);
            }
            toast.error(error.message || "Could not update wishlist.");
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "user", "stats"],
            });
        },
    });

    const image = listing.images?.[0] || "/file.svg";
    const conditionLabel = listing.condition.replace("-", " ");

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:border-primary/35 hover:shadow-md">
            {/* Image frame with floating condition pill & wishlist heart */}
            <div className="relative overflow-hidden bg-muted">
                <Link
                    href={`/listings/${listing._id}`}
                    className="block aspect-square sm:aspect-4/3"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={image}
                        alt={listing.title}
                        className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                </Link>

                {/* Subtle top gradient so floating chips read clearly on bright photos */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/25 to-transparent"
                />

                {/* Condition pill */}
                <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold capitalize text-foreground shadow-xs backdrop-blur-sm sm:top-2.5 sm:left-2.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
                    {conditionLabel}
                </span>

                {/* Wishlist toggle button (all breakpoints) */}
                {isAuthenticated ? (
                    <button
                        type="button"
                        aria-label={
                            isSaved
                                ? "Remove from wishlist"
                                : "Save to wishlist"
                        }
                        aria-pressed={isSaved}
                        title={
                            isSaved
                                ? "Remove from wishlist"
                                : "Save to wishlist"
                        }
                        disabled={toggleWishlist.isPending}
                        onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            toggleWishlist.mutate(isSaved);
                        }}
                        className={cn(
                            "absolute top-2 right-2 grid size-7 cursor-pointer place-items-center rounded-full shadow-xs backdrop-blur-sm transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-70 sm:top-2.5 sm:right-2.5 sm:size-8",
                            isSaved
                                ? "bg-background text-accent"
                                : "bg-background/90 text-foreground hover:bg-background hover:text-accent",
                        )}
                    >
                        <Heart
                            aria-hidden="true"
                            className={cn(
                                "size-3.5 transition-transform duration-200 sm:size-4",
                                isSaved && "scale-110 fill-accent text-accent",
                            )}
                        />
                    </button>
                ) : (
                    <Link
                        href="/login"
                        aria-label="Sign in to save to wishlist"
                        title="Sign in to save"
                        className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-background/90 text-foreground shadow-xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:bg-background hover:text-accent sm:top-2.5 sm:right-2.5 sm:size-8"
                    >
                        <Heart
                            aria-hidden="true"
                            className="size-3.5 sm:size-4"
                        />
                    </Link>
                )}
            </div>

            {/* Card details */}
            <Link
                href={`/listings/${listing._id}`}
                className="flex flex-1 flex-col p-2.5 sm:p-4"
            >
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-primary sm:text-[11px]">
                    {listing.category?.name || "Marketplace"}
                </p>

                <h3 className="mt-1 line-clamp-2 font-display text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:mt-1.5 sm:text-base">
                    {listing.title}
                </h3>

                <div className="mt-auto flex items-end justify-between gap-2 pt-3 sm:pt-4">
                    <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-primary tabular-nums sm:text-lg">
                            {listing.price.toLocaleString("en-BD")} BDT
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground sm:text-xs">
                            <MapPin
                                aria-hidden="true"
                                className="size-3 shrink-0"
                            />
                            <span className="truncate">{listing.location}</span>
                        </p>
                    </div>

                    <span
                        aria-hidden="true"
                        className="hidden size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:grid"
                    >
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                </div>
            </Link>
        </article>
    );
}
