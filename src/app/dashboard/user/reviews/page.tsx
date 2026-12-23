"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpDown,
    ChevronDown,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Star,
    X,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface Review {
    _id: string;
    orderId?: string;
    rating: number;
    comment: string;
    createdAt?: string;
}

interface OrderSummary {
    _id: string;
    listingTitle?: string;
    listingImage?: string;
    createdAt?: string;
}

type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1";
type SortOption = "newest" | "oldest" | "highest" | "lowest";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const RATING_VALUES = ["5", "4", "3", "2", "1"] as const;

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "highest", label: "Highest rated" },
    { value: "lowest", label: "Lowest rated" },
];

function shortOrderId(id?: string) {
    if (!id) return "—";
    return id.length > 8 ? `#${id.slice(-8).toUpperCase()}` : id;
}

function formatDate(dateStr?: string) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function getRatingMeta(rating: number) {
    if (rating >= 5) {
        return {
            label: "Excellent",
            className: "border-primary/25 bg-primary/10 text-primary",
        };
    }
    if (rating >= 4) {
        return {
            label: "Good",
            className: "border-primary/20 bg-primary/5 text-primary",
        };
    }
    if (rating >= 3) {
        return {
            label: "Average",
            className: "border-accent/40 bg-accent/10 text-accent-foreground",
        };
    }
    if (rating >= 2) {
        return {
            label: "Poor",
            className: "border-destructive/25 bg-destructive/5 text-destructive",
        };
    }
    return {
        label: "Very poor",
        className: "border-destructive/30 bg-destructive/10 text-destructive",
    };
}

function StarRow({
    rating,
    size = "sm",
}: {
    rating: number;
    size?: "sm" | "md";
}) {
    return (
        <span
            className="inline-flex items-center gap-0.5"
            aria-label={`${rating} out of 5 stars`}
        >
            {Array.from({ length: 5 }).map((_, index) => (
                <Star
                    key={index}
                    aria-hidden="true"
                    className={cn(
                        size === "md" ? "size-4" : "size-3.5",
                        index < rating
                            ? "fill-accent text-accent"
                            : "text-border",
                    )}
                />
            ))}
        </span>
    );
}

function ReviewsLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your reviews...</span>
            <div aria-hidden="true" className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
                    <Card className="rounded-2xl shadow-xs">
                        <CardContent className="space-y-4">
                            <Skeleton className="h-3 w-28" />
                            <Skeleton className="h-12 w-28" />
                            <Skeleton className="h-4 w-40" />
                            <div className="grid grid-cols-2 gap-2">
                                <Skeleton className="h-16 rounded-xl" />
                                <Skeleton className="h-16 rounded-xl" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl shadow-xs">
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-3 w-24" />
                            </div>
                            {Array.from({ length: 5 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-2.5"
                                >
                                    <Skeleton className="h-4 w-8" />
                                    <Skeleton className="h-2 flex-1 rounded-full" />
                                    <Skeleton className="h-4 w-6" />
                                    <Skeleton className="h-4 w-10" />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <Skeleton className="h-10 min-w-0 flex-1 rounded-xl" />
                        <Skeleton className="h-10 w-full rounded-xl sm:w-44" />
                        <Skeleton className="h-4 w-28 shrink-0" />
                    </CardContent>
                </Card>

                <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Card key={index} className="rounded-2xl shadow-xs">
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <Skeleton className="h-5 w-40" />
                                    <Skeleton className="h-4 w-20" />
                                </div>
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-4/5" />
                                <div className="flex items-center gap-3 border-t border-border/70 pt-3">
                                    <Skeleton className="size-10 shrink-0 rounded-lg" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-2/3" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function UserReviewsPage() {
    const [search, setSearch] = useState("");
    const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
    const [sortBy, setSortBy] = useState<SortOption>("newest");

    const reviewsQuery = useQuery({
        queryKey: ["reviews", "mine"],
        queryFn: () => bffGet<{ reviews: Review[] }>("/reviews/mine"),
    });
    const ordersQuery = useQuery({
        queryKey: ["orders", "mine"],
        queryFn: () =>
            bffGet<{ orders: OrderSummary[] }>("/orders/mine"),
    });

    const allReviews = useMemo(
        () => reviewsQuery.data?.reviews ?? [],
        [reviewsQuery.data?.reviews],
    );

    const orderMap = useMemo(() => {
        const map = new Map<string, OrderSummary>();
        for (const order of ordersQuery.data?.orders ?? []) {
            map.set(order._id, order);
        }
        return map;
    }, [ordersQuery.data?.orders]);

    const ratingCounts = useMemo(() => {
        const counts: Record<RatingFilter, number> = {
            all: allReviews.length,
            "5": 0,
            "4": 0,
            "3": 0,
            "2": 0,
            "1": 0,
        };
        for (const review of allReviews) {
            const key = String(review.rating) as "5" | "4" | "3" | "2" | "1";
            if (key in counts) {
                counts[key] += 1;
            }
        }
        return counts;
    }, [allReviews]);

    const stats = useMemo(() => {
        const total = allReviews.length;
        const sum = allReviews.reduce(
            (acc, review) => acc + (review.rating || 0),
            0,
        );
        const averageValue = total > 0 ? sum / total : 0;

        return {
            total,
            averageValue,
            averageText: total > 0 ? averageValue.toFixed(1) : "—",
            fiveStar: ratingCounts["5"],
            positivePercent:
                total > 0
                    ? Math.round(
                          ((ratingCounts["4"] + ratingCounts["5"]) / total) *
                              100,
                      )
                    : 0,
        };
    }, [allReviews, ratingCounts]);

    const filteredReviews = useMemo(() => {
        const query = search.trim().toLowerCase();

        const filtered = allReviews.filter((review) => {
            if (
                ratingFilter !== "all" &&
                String(review.rating) !== ratingFilter
            ) {
                return false;
            }
            if (!query) return true;

            const order = review.orderId
                ? orderMap.get(review.orderId)
                : undefined;
            const searchable = [
                review.comment,
                review.orderId,
                shortOrderId(review.orderId),
                order?.listingTitle,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return searchable.includes(query);
        });

        return [...filtered].sort((left, right) => {
            if (sortBy === "highest") return right.rating - left.rating;
            if (sortBy === "lowest") return left.rating - right.rating;

            const leftTime = left.createdAt
                ? new Date(left.createdAt).getTime()
                : 0;
            const rightTime = right.createdAt
                ? new Date(right.createdAt).getTime()
                : 0;

            return sortBy === "oldest"
                ? leftTime - rightTime
                : rightTime - leftTime;
        });
    }, [allReviews, orderMap, ratingFilter, search, sortBy]);

    const ratingBreakdown = RATING_VALUES.map((value) => ({
        value,
        count: ratingCounts[value],
        percent:
            stats.total > 0
                ? Math.round((ratingCounts[value] / stats.total) * 100)
                : 0,
    }));

    const hasActiveFilters =
        Boolean(search.trim()) ||
        ratingFilter !== "all" ||
        sortBy !== "newest";
    const isRefreshing =
        reviewsQuery.isFetching || ordersQuery.isFetching;

    function resetFilters() {
        setSearch("");
        setRatingFilter("all");
        setSortBy("newest");
    }

    function refreshAll() {
        void reviewsQuery.refetch();
        void ordersQuery.refetch();
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="My Reviews"
                    description="See the feedback you have shared and revisit the orders behind it."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={isRefreshing}
                        onClick={refreshAll}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                isRefreshing && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/user/orders" />}
                    >
                        View orders
                        <ArrowRight aria-hidden="true" />
                    </Button>
                </DashboardPageHeader>

                {reviewsQuery.isLoading ? (
                    <ReviewsLoadingSkeleton />
                ) : reviewsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load your reviews
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={reviewsQuery.isFetching}
                                onClick={() => void reviewsQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        reviewsQuery.isFetching &&
                                            "animate-spin",
                                    )}
                                />
                                Try again
                            </Button>
                        </CardContent>
                    </Card>
                ) : allReviews.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                                <Star aria-hidden="true" className="size-6" />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold sm:text-xl">
                                No reviews yet
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Reviews become available after an order is
                                delivered.
                            </p>
                            <Button
                                nativeButton={false}
                                className="mt-5 h-10 rounded-xl"
                                render={
                                    <Link href="/dashboard/user/orders" />
                                }
                            >
                                View orders
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <section
                            aria-label="Review overview"
                            className="grid gap-4 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]"
                        >
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <Card className="h-full rounded-2xl bg-primary/5 shadow-xs ring-primary/15">
                                    <CardContent className="flex h-full flex-1 flex-col justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                                Average rating
                                            </p>
                                            <div className="mt-2 flex items-end gap-2">
                                                <p className="font-display text-4xl font-bold leading-none tabular-nums sm:text-5xl">
                                                    {stats.averageText}
                                                </p>
                                                <span className="pb-1 text-sm font-medium text-muted-foreground">
                                                    / 5
                                                </span>
                                            </div>
                                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                                <StarRow
                                                    rating={Math.round(
                                                        stats.averageValue,
                                                    )}
                                                    size="md"
                                                />
                                                <span className="text-xs font-medium text-muted-foreground">
                                                    From {stats.total}{" "}
                                                    {stats.total === 1
                                                        ? "review"
                                                        : "reviews"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="rounded-xl bg-background/70 px-3 py-2.5 ring-1 ring-border/60">
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    5-star reviews
                                                </p>
                                                <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                                                    {stats.fiveStar}
                                                </p>
                                            </div>
                                            <div className="rounded-xl bg-background/70 px-3 py-2.5 ring-1 ring-border/60">
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    Positive (4–5)
                                                </p>
                                                <p className="mt-0.5 font-display text-lg font-bold tabular-nums">
                                                    {stats.positivePercent}%
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.05,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <Card className="h-full rounded-2xl shadow-xs">
                                    <CardContent className="space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <h2 className="font-display text-sm font-semibold">
                                                    Rating breakdown
                                                </h2>
                                                <p className="text-xs text-muted-foreground">
                                                    Select a rating to filter
                                                    your reviews
                                                </p>
                                            </div>
                                            {ratingFilter !== "all" && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 rounded-lg px-2 text-xs"
                                                    onClick={() =>
                                                        setRatingFilter("all")
                                                    }
                                                >
                                                    All ratings
                                                </Button>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            {ratingBreakdown.map((item) => {
                                                const isActive =
                                                    ratingFilter === item.value;

                                                return (
                                                    <button
                                                        key={item.value}
                                                        type="button"
                                                        aria-pressed={isActive}
                                                        disabled={item.count === 0}
                                                        onClick={() =>
                                                            setRatingFilter(
                                                                isActive
                                                                    ? "all"
                                                                    : item.value,
                                                            )
                                                        }
                                                        className={cn(
                                                            "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50",
                                                            isActive
                                                                ? "bg-primary/10"
                                                                : "hover:bg-muted/60",
                                                        )}
                                                    >
                                                        <span className="flex w-8 shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums">
                                                            {item.value}
                                                            <Star
                                                                aria-hidden="true"
                                                                className="size-3 fill-accent text-accent"
                                                            />
                                                        </span>
                                                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                                            <span
                                                                className={cn(
                                                                    "block h-full rounded-full transition-[width]",
                                                                    isActive
                                                                        ? "bg-primary"
                                                                        : "bg-primary/65",
                                                                )}
                                                                style={{
                                                                    width: `${item.percent}%`,
                                                                }}
                                                            />
                                                        </span>
                                                        <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums">
                                                            {item.count}
                                                        </span>
                                                        <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                                                            {item.percent}%
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        </section>

                        <motion.section
                            aria-label="Search and sort reviews"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.1,
                                ease: EASE_OUT,
                            }}
                        >
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap">
                                    <div className="relative min-w-0 flex-1 basis-60">
                                        <Search
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <Input
                                            value={search}
                                            onChange={(event) =>
                                                setSearch(event.target.value)
                                            }
                                            placeholder="Search comments, items, or order ID..."
                                            aria-label="Search reviews by comment, item, or order ID"
                                            className="h-10 rounded-xl pl-9 pr-10"
                                        />
                                        {search && (
                                            <button
                                                type="button"
                                                aria-label="Clear search"
                                                onClick={() => setSearch("")}
                                                className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </button>
                                        )}
                                    </div>

                                    <div className="relative min-w-0 flex-1 sm:w-44 sm:flex-none">
                                        <ArrowUpDown
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <select
                                            value={sortBy}
                                            onChange={(event) =>
                                                setSortBy(
                                                    event.target
                                                        .value as SortOption,
                                                )
                                            }
                                            aria-label="Sort reviews"
                                            className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-input bg-background pl-9 pr-9 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:w-44"
                                        >
                                            {SORT_OPTIONS.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                        />
                                    </div>

                                    {hasActiveFilters && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-10 shrink-0 rounded-xl"
                                            onClick={resetFilters}
                                        >
                                            <RotateCcw
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Reset filters
                                        </Button>
                                    )}

                                    <p
                                        aria-live="polite"
                                        className="shrink-0 text-xs font-medium text-muted-foreground sm:ml-auto"
                                    >
                                        Showing{" "}
                                        <span className="font-semibold text-foreground tabular-nums">
                                            {filteredReviews.length}
                                        </span>{" "}
                                        of{" "}
                                        <span className="font-semibold text-foreground tabular-nums">
                                            {allReviews.length}
                                        </span>{" "}
                                        {allReviews.length === 1
                                            ? "review"
                                            : "reviews"}
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.section>

                        {filteredReviews.length === 0 ? (
                            <Card className="rounded-2xl border-dashed">
                                <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                                    <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                                        <Search
                                            aria-hidden="true"
                                            className="size-6"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        No matching reviews
                                    </h2>
                                    <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                        Try a different search term, rating, or
                                        sort option.
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="mt-5 h-10 rounded-xl"
                                        onClick={resetFilters}
                                    >
                                        <RotateCcw
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                        Clear filters
                                    </Button>
                                </CardContent>
                            </Card>
                        ) : (
                            <section aria-label="Your reviews">
                                <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                                    {filteredReviews.map((review, index) => {
                                        const meta = getRatingMeta(
                                            review.rating,
                                        );
                                        const order = review.orderId
                                            ? orderMap.get(review.orderId)
                                            : undefined;
                                        const orderTitle =
                                            order?.listingTitle ||
                                            "Purchased order";

                                        return (
                                            <motion.li
                                                key={review._id}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{
                                                    opacity: 1,
                                                    y: 0,
                                                }}
                                                transition={{
                                                    duration: 0.25,
                                                    delay:
                                                        Math.min(index, 6) *
                                                        0.03,
                                                    ease: EASE_OUT,
                                                }}
                                                className="min-w-0"
                                            >
                                                <Card className="group/review h-full rounded-2xl shadow-xs transition-shadow duration-200 hover:shadow-md">
                                                    <CardContent className="flex h-full flex-col gap-3">
                                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <StarRow
                                                                    rating={
                                                                        review.rating
                                                                    }
                                                                />
                                                                <Badge
                                                                    variant="outline"
                                                                    className={cn(
                                                                        "h-6 px-2 normal-case tracking-normal",
                                                                        meta.className,
                                                                    )}
                                                                >
                                                                    {meta.label}
                                                                </Badge>
                                                            </div>
                                                            <time
                                                                dateTime={
                                                                    review.createdAt
                                                                }
                                                                className="shrink-0 pt-0.5 text-xs text-muted-foreground"
                                                            >
                                                                {formatDate(
                                                                    review.createdAt,
                                                                )}
                                                            </time>
                                                        </div>

                                                        <p className="flex-1 whitespace-pre-line wrap-break-word text-sm leading-6 text-foreground">
                                                            {review.comment}
                                                        </p>

                                                        {review.orderId && (
                                                            <div className="mt-auto border-t border-border/70 pt-3">
                                                                <Link
                                                                    href={`/dashboard/user/orders/${review.orderId}`}
                                                                    aria-label={`View order ${shortOrderId(review.orderId)}`}
                                                                    className="-mx-1.5 flex items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                                                >
                                                                    {order?.listingImage ? (
                                                                        // eslint-disable-next-line @next/next/no-img-element
                                                                        <img
                                                                            src={
                                                                                order.listingImage
                                                                            }
                                                                            alt=""
                                                                            loading="lazy"
                                                                            decoding="async"
                                                                            className="size-10 shrink-0 rounded-lg object-cover ring-1 ring-border"
                                                                        />
                                                                    ) : (
                                                                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                                                                            <ShoppingBag
                                                                                aria-hidden="true"
                                                                                className="size-4"
                                                                            />
                                                                        </span>
                                                                    )}
                                                                    <div className="min-w-0 flex-1">
                                                                        <p className="truncate text-xs font-semibold sm:text-sm">
                                                                            {
                                                                                orderTitle
                                                                            }
                                                                        </p>
                                                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                                            Order{" "}
                                                                            {shortOrderId(
                                                                                review.orderId,
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                    <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                                                                        View
                                                                        <span className="hidden sm:inline">
                                                                            {" "}
                                                                            order
                                                                        </span>
                                                                        <ArrowRight
                                                                            aria-hidden="true"
                                                                            className="size-3.5 transition-transform duration-200 group-hover/review:translate-x-0.5"
                                                                        />
                                                                    </span>
                                                                </Link>
                                                            </div>
                                                        )}
                                                    </CardContent>
                                                </Card>
                                            </motion.li>
                                        );
                                    })}
                                </ul>
                            </section>
                        )}
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
