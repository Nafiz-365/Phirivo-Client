"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import {
    ArrowRight,
    ArrowUpRight,
    CalendarDays,
    Heart,
    MapPin,
    Share2,
    ShieldCheck,
    Sparkles,
    Star,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { Listing } from "@/lib/listings";
import { getInitials } from "@/lib/profile";
import { bffDelete, bffGet, bffPost } from "@/lib/server-api";
import type { PublicShop } from "@/lib/shops";
import { cn } from "@/lib/utils";

interface WishlistResponse {
    listings: Listing[];
}

interface ListingPurchaseCardProps {
    listing: Listing;
    shop?: PublicShop | null;
    shopLoading: boolean;
    shopError: boolean;
    buyAnchorRef: RefObject<HTMLDivElement | null>;
    onBuy: () => void;
}

function formatListedDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function ListingPurchaseCard({
    listing,
    shop,
    shopLoading,
    shopError,
    buyAnchorRef,
    onBuy,
}: ListingPurchaseCardProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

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
            const previous = queryClient.getQueryData<WishlistResponse>([
                "wishlist",
            ]);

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

    function handleToggleWishlist() {
        if (isAuthLoading) return;
        if (!isAuthenticated) {
            router.push(`/login?callbackUrl=/listings/${listing._id}`);
            return;
        }
        toggleWishlist.mutate(isSaved);
    }

    async function handleShare() {
        const url = window.location.href;
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({
                    title: listing.title,
                    url,
                });
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }
                toast.error("Could not open share options.");
            }
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Listing link copied.");
        } catch {
            toast.error("Could not copy the link.");
        }
    }

    const sellerName =
        listing.seller?.businessName ||
        listing.seller?.name ||
        "Phirivo Seller";
    const shopSlug = listing.seller?.shopSlug || null;
    const shopRating = shop?.rating;
    const listedDate = formatListedDate(listing.createdAt);
    const isAvailable = listing.status === "approved";
    const isWishlistBusy =
        toggleWishlist.isPending ||
        isAuthLoading ||
        (isAuthenticated && wishlistQuery.isLoading);

    return (
        <aside
            aria-label="Purchase options"
            className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start"
        >
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="h-6 rounded-full px-2.5">
                    {listing.category?.name || "Uncategorized"}
                </Badge>
                <Badge
                    variant="outline"
                    className="h-6 rounded-full px-2.5 capitalize"
                >
                    {listing.condition.replace("-", " ")}
                </Badge>
                {listing.isFeatured && (
                    <Badge
                        variant="outline"
                        className="h-6 gap-1 rounded-full border-accent/35 bg-accent/10 px-2.5 text-foreground"
                    >
                        <Sparkles
                            aria-hidden="true"
                            className="text-accent"
                        />
                        Featured
                    </Badge>
                )}
            </div>

            <h1 className="mt-3 break-words font-display text-[1.65rem] font-bold leading-tight tracking-tight sm:text-3xl">
                {listing.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                    <MapPin
                        aria-hidden="true"
                        className="size-4 shrink-0"
                    />
                    <span className="truncate" title={listing.location}>
                        {listing.location}
                    </span>
                </span>
                {listedDate && (
                    <span className="inline-flex shrink-0 items-center gap-1.5">
                        <CalendarDays
                            aria-hidden="true"
                            className="size-4 shrink-0"
                        />
                        Listed {listedDate}
                    </span>
                )}
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-1.5">
                <span className="font-display text-4xl font-bold tracking-tight text-primary tabular-nums">
                    {listing.price.toLocaleString("en-BD", {
                        maximumFractionDigits: 2,
                    })}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">
                    BDT
                </span>
            </div>

            <div ref={buyAnchorRef} className="mt-5">
                <Button
                    type="button"
                    size="lg"
                    variant="accent"
                    onClick={onBuy}
                    disabled={!isAvailable}
                    className="h-12 w-full rounded-xl text-base font-bold shadow-sm shadow-accent/25 transition-all duration-150 hover:-translate-y-0.5 hover:bg-accent/95 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                    {isAvailable ? "Buy Now" : "Unavailable"}
                    {isAvailable && (
                        <ArrowRight
                            aria-hidden="true"
                            className="size-4 transition-transform duration-150 group-hover/button:translate-x-0.5 motion-reduce:transition-none"
                        />
                    )}
                </Button>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs leading-5 text-muted-foreground">
                <ShieldCheck
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary"
                />
                Secure checkout · BDT payments via Stripe
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleToggleWishlist}
                    disabled={isWishlistBusy}
                    aria-pressed={isAuthenticated ? isSaved : undefined}
                    aria-label={
                        isSaved
                            ? "Remove from wishlist"
                            : isAuthenticated
                              ? "Save to wishlist"
                              : "Sign in to save to wishlist"
                    }
                    className={cn(
                        "h-11 rounded-xl bg-background",
                        isSaved &&
                            "border-accent/40 bg-accent/5 hover:bg-accent/10",
                    )}
                >
                    <Heart
                        aria-hidden="true"
                        className={cn(
                            "size-4",
                            isSaved && "fill-accent text-accent",
                        )}
                    />
                    {isSaved ? "Saved" : "Save"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleShare}
                    className="h-11 rounded-xl bg-background"
                >
                    <Share2 aria-hidden="true" className="size-4" />
                    Share
                </Button>
            </div>

            <div className="mt-5 border-t border-border pt-4">
                <div className="flex items-center gap-3">
                    <Avatar className="size-11 shrink-0 rounded-xl border border-border/70">
                        {listing.seller?.image && (
                            <AvatarImage
                                src={listing.seller.image}
                                alt=""
                            />
                        )}
                        <AvatarFallback className="rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                            {getInitials(sellerName, "S")}
                        </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                            <span className="truncate">{sellerName}</span>
                            <ShieldCheck
                                aria-hidden="true"
                                className="size-4 shrink-0 text-primary"
                            />
                            <span className="sr-only">Verified seller</span>
                        </p>
                        <div className="mt-0.5 flex min-h-4 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                            {shopRating &&
                            shopRating.count > 0 &&
                            shopRating.average !== null ? (
                                <span
                                    aria-label={`Rated ${shopRating.average.toFixed(1)} out of 5 from ${shopRating.count} ${
                                        shopRating.count === 1
                                            ? "review"
                                            : "reviews"
                                    }`}
                                    className="inline-flex items-center gap-1"
                                >
                                    <Star
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 fill-accent text-accent"
                                    />
                                    <span className="font-medium text-foreground">
                                        {shopRating.average.toFixed(1)}
                                    </span>
                                    <span>({shopRating.count})</span>
                                </span>
                            ) : shopLoading ? (
                                <span
                                    aria-hidden="true"
                                    className="h-3 w-24 animate-pulse rounded bg-muted"
                                />
                            ) : shopError ? (
                                <span>Shop rating unavailable</span>
                            ) : (
                                <span>No shop reviews yet</span>
                            )}
                        </div>
                    </div>

                    {shopSlug && (
                        <Link
                            href={`/shops/${shopSlug}`}
                            aria-label={`Visit ${sellerName} shop`}
                            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/35 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                        >
                            Shop
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-3.5"
                            />
                        </Link>
                    )}
                </div>
            </div>
        </aside>
    );
}
