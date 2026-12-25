"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchListingReviews } from "@/lib/listings";
import { cn } from "@/lib/utils";

const INITIAL_VISIBLE_REVIEWS = 4;

function StarRating({
    rating,
    size = "sm",
}: {
    rating: number;
    size?: "sm" | "md";
}) {
    const filledStars = Math.max(0, Math.min(5, Math.round(rating)));
    return (
        <span
            role="img"
            aria-label={`${rating} out of 5 stars`}
            className="inline-flex items-center gap-0.5"
        >
            {Array.from({ length: 5 }).map((_, index) => (
                <Star
                    key={index}
                    aria-hidden="true"
                    className={cn(
                        size === "md" ? "size-4" : "size-3.5",
                        index < filledStars
                            ? "fill-accent text-accent"
                            : "fill-transparent text-muted-foreground/35",
                    )}
                />
            ))}
        </span>
    );
}

function formatReviewDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function ListingReviews({ listingId }: { listingId: string }) {
    const [showAll, setShowAll] = useState(false);
    const reviewsQuery = useQuery({
        queryKey: ["reviews", "listing", listingId],
        queryFn: () => fetchListingReviews(listingId),
        staleTime: 60_000,
    });

    const reviews = reviewsQuery.data ?? [];
    const reviewCount = reviews.length;
    const averageRating =
        reviewCount > 0
            ? reviews.reduce((total, review) => total + review.rating, 0) /
              reviewCount
            : 0;
    const visibleReviews = showAll
        ? reviews
        : reviews.slice(0, INITIAL_VISIBLE_REVIEWS);
    const hasMoreReviews = reviewCount > INITIAL_VISIBLE_REVIEWS;

    return (
        <section
            id="reviews"
            aria-labelledby="listing-reviews-heading"
            className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:col-start-1 lg:row-start-3"
        >
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                        Community feedback
                    </p>
                    <h2
                        id="listing-reviews-heading"
                        className="mt-1 font-display text-xl font-bold"
                    >
                        Buyer reviews
                    </h2>
                </div>

                {!reviewsQuery.isPending &&
                    !(reviewsQuery.isError && reviewCount === 0) &&
                    reviewCount > 0 && (
                        <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/30 px-3 py-2">
                            <span className="font-display text-2xl font-bold leading-none text-primary tabular-nums">
                                {averageRating.toFixed(1)}
                            </span>
                            <div>
                                <StarRating
                                    rating={averageRating}
                                    size="md"
                                />
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                    {reviewCount}{" "}
                                    {reviewCount === 1 ? "review" : "reviews"}
                                </p>
                            </div>
                        </div>
                    )}
            </div>

            <div className="mt-5">
                {reviewsQuery.isPending ? (
                    <div
                        role="status"
                        aria-label="Loading buyer reviews"
                        className="space-y-5"
                    >
                        {Array.from({ length: 2 }).map((_, index) => (
                            <div key={index} className="flex gap-3">
                                <Skeleton className="size-9 shrink-0 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <Skeleton className="h-3.5 w-28" />
                                        <Skeleton className="h-3.5 w-20" />
                                    </div>
                                    <Skeleton className="h-3.5 w-full" />
                                    <Skeleton className="h-3.5 w-4/5" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : reviewsQuery.isError && reviewCount === 0 ? (
                    <div
                        role="alert"
                        className="flex flex-col items-start gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <p className="text-sm text-muted-foreground">
                            Reviews could not be loaded right now.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void reviewsQuery.refetch()}
                            disabled={reviewsQuery.isFetching}
                            className="h-11 shrink-0 rounded-xl bg-background px-4"
                        >
                            <RefreshCw
                                aria-hidden="true"
                                className={cn(
                                    "size-3.5",
                                    reviewsQuery.isFetching &&
                                        "animate-spin motion-reduce:animate-none",
                                )}
                            />
                            {reviewsQuery.isFetching
                                ? "Retrying..."
                                : "Try again"}
                        </Button>
                    </div>
                ) : reviewCount === 0 ? (
                    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-muted/15 px-4 py-8 text-center">
                        <span
                            aria-hidden="true"
                            className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground"
                        >
                            <Star className="size-5" />
                        </span>
                        <p className="mt-3 font-display text-base font-semibold">
                            No reviews yet
                        </p>
                        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
                            Reviews from verified buyers will appear here after
                            a delivered order.
                        </p>
                    </div>
                ) : (
                    <>
                        <ul className="divide-y divide-border/70">
                            {visibleReviews.map((review, index) => {
                                const date = formatReviewDate(
                                    review.createdAt,
                                );
                                return (
                                    <li
                                        key={`${review.createdAt}-${index}`}
                                        className="py-4 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-start gap-3">
                                            <span
                                                aria-hidden="true"
                                                className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                                            >
                                                <ShieldCheck className="size-4" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                        <p className="text-sm font-semibold text-foreground">
                                                            Verified buyer
                                                        </p>
                                                        {date && (
                                                            <span className="text-xs text-muted-foreground">
                                                                {date}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <StarRating
                                                        rating={review.rating}
                                                    />
                                                </div>
                                                <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-muted-foreground">
                                                    {review.comment}
                                                </p>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        {hasMoreReviews && (
                            <div className="mt-5 border-t border-border/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setShowAll((current) => !current)
                                    }
                                    className="h-11 w-full rounded-xl bg-background sm:w-auto"
                                >
                                    {showAll
                                        ? "Show fewer reviews"
                                        : `Show all ${reviewCount} reviews`}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}
