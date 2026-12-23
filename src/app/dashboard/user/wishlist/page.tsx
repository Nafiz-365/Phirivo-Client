"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    Heart,
    MapPin,
    RefreshCw,
    RotateCcw,
    Search,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffDelete, bffGet, bffPost } from "@/lib/server-api";
import type { Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

interface WishlistResponse {
    listings: Listing[];
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function formatBdt(amount: number) {
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    return `${safeAmount.toLocaleString("en-BD", {
        maximumFractionDigits: 2,
    })} BDT`;
}

function WishlistCard({
    listing,
    index,
    onRemove,
}: {
    listing: Listing;
    index: number;
    onRemove: (listing: Listing) => void;
}) {
    const title = listing.title?.trim() || "Untitled listing";
    const href = `/listings/${listing._id}`;
    const isAvailable = listing.status === "approved";
    const unavailableLabel =
        listing.status === "sold" ? "Sold" : "Unavailable";
    const conditionLabel = listing.condition?.replace("-", " ") || "used";
    const image = listing.images?.[0] || "/file.svg";

    return (
        <motion.li
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.22,
                delay: Math.min(index, 7) * 0.025,
                ease: EASE_OUT,
            }}
            className="min-w-0"
        >
            <Card
                size="sm"
                className="group h-full gap-0 overflow-hidden rounded-2xl py-0 shadow-xs transition-shadow duration-200 hover:shadow-md"
            >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                    {isAvailable ? (
                        <Link
                            href={href}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="block size-full"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={image}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                            />
                        </Link>
                    ) : (
                        <div className="size-full">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={image}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="size-full object-cover opacity-55 grayscale"
                            />
                        </div>
                    )}

                    {!isAvailable && (
                        <Badge
                            variant="outline"
                            className="absolute left-2 top-2 h-6 border-border bg-background/90 px-2 text-xs font-semibold text-muted-foreground shadow-sm backdrop-blur"
                        >
                            {unavailableLabel}
                        </Badge>
                    )}

                    <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        aria-label={`Remove ${title} from wishlist`}
                        title="Remove from wishlist"
                        onClick={() => onRemove(listing)}
                        className="absolute right-2 top-2 size-9 rounded-full bg-background/90 text-accent shadow-sm backdrop-blur hover:bg-destructive/10 hover:text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
                    >
                        <Heart
                            aria-hidden="true"
                            className="size-4 fill-current"
                        />
                    </Button>
                </div>

                <CardContent className="flex flex-1 flex-col p-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate font-semibold uppercase tracking-wide text-primary">
                            {listing.category?.name || "Marketplace"}
                        </span>
                        <span className="shrink-0 capitalize text-muted-foreground">
                            {conditionLabel}
                        </span>
                    </div>

                    <h2 className="mt-1.5 min-h-10 font-display text-sm font-semibold leading-snug">
                        {isAvailable ? (
                            <Link
                                href={href}
                                className="line-clamp-2 rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                {title}
                            </Link>
                        ) : (
                            <span className="line-clamp-2 text-muted-foreground">
                                {title}
                            </span>
                        )}
                    </h2>

                    <p
                        className={cn(
                            "mb-3 mt-1.5 font-display text-base font-bold tabular-nums",
                            isAvailable
                                ? "text-primary"
                                : "text-muted-foreground",
                        )}
                    >
                        {formatBdt(listing.price)}
                    </p>

                    <div className="mt-auto flex items-center gap-1 border-t border-border/60 pt-2.5">
                        <MapPin
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-muted-foreground"
                        />
                        <span className="truncate text-xs text-muted-foreground">
                            {listing.location || "Location unavailable"}
                        </span>
                    </div>
                </CardContent>
            </Card>
        </motion.li>
    );
}

function WishlistLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your wishlist...</span>
            <div aria-hidden="true" className="space-y-6">
                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Skeleton className="h-10 w-full rounded-xl sm:max-w-xs" />
                        <Skeleton className="h-4 w-28" />
                    </CardContent>
                </Card>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <Card
                            key={index}
                            size="sm"
                            className="gap-0 overflow-hidden rounded-2xl py-0 shadow-xs"
                        >
                            <Skeleton className="aspect-[4/3] w-full rounded-none" />
                            <CardContent className="space-y-2 p-3">
                                <div className="flex justify-between gap-2">
                                    <Skeleton className="h-3 w-16" />
                                    <Skeleton className="h-3 w-10" />
                                </div>
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-2/3" />
                                <Skeleton className="h-5 w-20" />
                                <Skeleton className="h-3 w-3/4" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

function WishlistErrorState({
    isRetrying,
    onRetry,
}: {
    isRetrying: boolean;
    onRetry: () => void;
}) {
    return (
        <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    Could not load your wishlist
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    Check your connection and try again. Your saved listings are
                    safe.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-10 rounded-xl"
                    disabled={isRetrying}
                    onClick={onRetry}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={cn("size-4", isRetrying && "animate-spin")}
                    />
                    Try again
                </Button>
            </CardContent>
        </Card>
    );
}

function EmptyWishlistState() {
    return (
        <Card className="rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Heart aria-hidden="true" className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold sm:text-xl">
                    Your wishlist is empty
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    Tap the heart on a listing while browsing to keep it here
                    for later.
                </p>
                <Button
                    nativeButton={false}
                    size="lg"
                    render={<Link href="/browse" />}
                    className="mt-5 h-10 rounded-xl"
                >
                    <Search aria-hidden="true" />
                    Browse listings
                </Button>
            </CardContent>
        </Card>
    );
}

function NoMatchingWishlistState({ onClear }: { onClear: () => void }) {
    return (
        <Card className="rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                    <Search aria-hidden="true" className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    No saved listings found
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    Try a different search term.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-10 rounded-xl"
                    onClick={onClear}
                >
                    <RotateCcw aria-hidden="true" className="size-4" />
                    Clear search
                </Button>
            </CardContent>
        </Card>
    );
}

export default function WishlistPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");

    const wishlistQuery = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => bffGet<WishlistResponse>("/users/wishlist"),
    });

    const restoreMutation = useMutation({
        mutationFn: (listing: Listing) =>
            bffPost<{ success: boolean }>("/users/wishlist", {
                listingId: listing._id,
            }),
        onMutate: async (listing) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist"] });
            const previous = queryClient.getQueryData<WishlistResponse>([
                "wishlist",
            ]);

            queryClient.setQueryData<WishlistResponse>(
                ["wishlist"],
                (current) => {
                    const currentListings = current?.listings ?? [];
                    if (
                        currentListings.some(
                            (item) => item._id === listing._id,
                        )
                    ) {
                        return { listings: currentListings };
                    }
                    return { listings: [listing, ...currentListings] };
                },
            );

            return { previous };
        },
        onSuccess: () => {
            toast.success("Restored to your wishlist.");
        },
        onError: (error: Error, _listing, context) => {
            if (context?.previous) {
                queryClient.setQueryData(["wishlist"], context.previous);
            }
            toast.error(error.message || "Could not restore listing.");
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "user", "stats"],
            });
        },
    });

    const removeMutation = useMutation({
        mutationFn: (listing: Listing) =>
            bffDelete<{ success: boolean }>(
                `/users/wishlist/${listing._id}`,
            ),
        onMutate: async (listing) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist"] });
            const previous = queryClient.getQueryData<WishlistResponse>([
                "wishlist",
            ]);

            queryClient.setQueryData<WishlistResponse>(
                ["wishlist"],
                (current) =>
                    current
                        ? {
                              listings: current.listings.filter(
                                  (item) => item._id !== listing._id,
                              ),
                          }
                        : current,
            );

            return { previous };
        },
        onSuccess: (_data, listing) => {
            toast.success("Removed from your wishlist.", {
                action: {
                    label: "Undo",
                    onClick: () => restoreMutation.mutate(listing),
                },
            });
        },
        onError: (error: Error, _listing, context) => {
            if (context?.previous) {
                queryClient.setQueryData(["wishlist"], context.previous);
            }
            toast.error(error.message || "Could not remove listing.");
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "user", "stats"],
            });
        },
    });

    const allListings = useMemo(
        () => wishlistQuery.data?.listings ?? [],
        [wishlistQuery.data?.listings],
    );

    const filteredListings = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return allListings;

        return allListings.filter((listing) => {
            const searchable = [
                listing.title,
                listing.category?.name,
                listing.location,
                listing.condition,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return searchable.includes(query);
        });
    }, [allListings, search]);

    const hasSearch = Boolean(search.trim());

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="Wishlist"
                    description="Saved listings, ready when you are."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={wishlistQuery.isFetching}
                        onClick={() => void wishlistQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                wishlistQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/browse" />}
                    >
                        <Search aria-hidden="true" />
                        Browse listings
                    </Button>
                </DashboardPageHeader>

                {wishlistQuery.isLoading ? (
                    <WishlistLoadingSkeleton />
                ) : wishlistQuery.isError ? (
                    <WishlistErrorState
                        isRetrying={wishlistQuery.isFetching}
                        onRetry={() => void wishlistQuery.refetch()}
                    />
                ) : allListings.length === 0 ? (
                    <EmptyWishlistState />
                ) : (
                    <>
                        <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.28,
                                delay: 0.06,
                                ease: EASE_OUT,
                            }}
                        >
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="relative w-full sm:max-w-xs">
                                        <Search
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <Input
                                            value={search}
                                            onChange={(event) =>
                                                setSearch(event.target.value)
                                            }
                                            placeholder="Search saved listings..."
                                            aria-label="Search saved listings"
                                            className="h-10 rounded-xl pl-9 pr-9"
                                        />
                                        {search && (
                                            <button
                                                type="button"
                                                aria-label="Clear search"
                                                onClick={() => setSearch("")}
                                                className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                            </button>
                                        )}
                                    </div>
                                    <p
                                        aria-live="polite"
                                        className="text-xs font-medium text-muted-foreground"
                                    >
                                        {hasSearch ? (
                                            <>
                                                Showing{" "}
                                                <span className="font-semibold text-foreground tabular-nums">
                                                    {filteredListings.length}
                                                </span>{" "}
                                                of{" "}
                                                <span className="font-semibold text-foreground tabular-nums">
                                                    {allListings.length}
                                                </span>{" "}
                                                saved listings
                                            </>
                                        ) : (
                                            <>
                                                <span className="font-semibold text-foreground tabular-nums">
                                                    {allListings.length}
                                                </span>{" "}
                                                saved{" "}
                                                {allListings.length === 1
                                                    ? "listing"
                                                    : "listings"}
                                            </>
                                        )}
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        {filteredListings.length === 0 ? (
                            <NoMatchingWishlistState
                                onClear={() => setSearch("")}
                            />
                        ) : (
                            <motion.section
                                aria-label="Saved listings"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.28,
                                    delay: 0.1,
                                    ease: EASE_OUT,
                                }}
                            >
                                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                    {filteredListings.map((listing, index) => (
                                        <WishlistCard
                                            key={listing._id}
                                            listing={listing}
                                            index={index}
                                            onRemove={(item) =>
                                                removeMutation.mutate(item)
                                            }
                                        />
                                    ))}
                                </ul>
                            </motion.section>
                        )}
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
