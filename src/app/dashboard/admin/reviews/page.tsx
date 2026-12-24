"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    CalendarDays,
    Check,
    Copy,
    Eye,
    MessageSquareText,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Star,
    Trash2,
    X,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetPortal,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { bffDelete, bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface AdminReview {
    _id: string;
    orderId?: string;
    reviewerId?: string;
    sellerId?: string;
    listingId?: string;
    rating: number;
    comment?: string;
    createdAt?: string;
}

type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1" | "low";
type SortOption = "newest" | "lowest" | "highest";
type StarKey = "1" | "2" | "3" | "4" | "5";

interface SummaryCardConfig {
    label: string;
    value: string;
    valueClassName?: string;
    hint: string;
    icon: LucideIcon;
    iconClass: string;
    active: boolean;
    onClick: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const RATING_FILTERS: Array<{ value: RatingFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "5", label: "5 stars" },
    { value: "4", label: "4 stars" },
    { value: "3", label: "3 stars" },
    { value: "2", label: "2 stars" },
    { value: "1", label: "1 star" },
    { value: "low", label: "Low (1-2)" },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
    { value: "newest", label: "Newest first" },
    { value: "lowest", label: "Lowest rating" },
    { value: "highest", label: "Highest rating" },
];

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

function formatDateTime(dateStr?: string) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatCount(value: number) {
    return (Number.isFinite(value) ? value : 0).toLocaleString("en-BD");
}

function shortId(id?: string) {
    if (!id) return "—";
    return id.length > 8 ? `#${id.slice(-8).toUpperCase()}` : id;
}

function ratingTone(rating: number) {
    if (rating <= 2) {
        return {
            label: "Low rating",
            className: "border-destructive/25 bg-destructive/5 text-destructive",
        };
    }
    if (rating === 3) {
        return {
            label: "Neutral",
            className: "border-accent/40 bg-accent/10 text-accent-foreground",
        };
    }
    if (rating === 5) {
        return {
            label: "Excellent",
            className: "border-primary/25 bg-primary/5 text-primary",
        };
    }
    return {
        label: "Positive",
        className: "border-primary/20 bg-primary/5 text-primary",
    };
}

function RatingBadge({ rating }: { rating: number }) {
    const tone = ratingTone(rating);
    return (
        <Badge
            variant="outline"
            className={cn("shrink-0", tone.className)}
        >
            {tone.label}
        </Badge>
    );
}

function StarRow({
    rating,
    size = "sm",
}: {
    rating: number;
    size?: "sm" | "md" | "lg";
}) {
    const iconClass =
        size === "lg" ? "size-5" : size === "md" ? "size-4" : "size-3.5";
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
                        iconClass,
                        index < rating
                            ? "fill-accent text-accent"
                            : "text-border",
                    )}
                />
            ))}
        </span>
    );
}

function Reveal({
    delay = 0,
    className,
    children,
}: {
    delay?: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay, ease: EASE_OUT }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

function SummaryCard({
    label,
    value,
    valueClassName,
    hint,
    icon: Icon,
    iconClass,
    active,
    onClick,
}: SummaryCardConfig) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "group flex h-full w-full items-center justify-between gap-2.5 rounded-2xl bg-card p-3 text-left text-sm shadow-xs ring-1 ring-foreground/10 transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                active && "ring-2 ring-primary/40",
            )}
        >
            <span className="block min-w-0">
                <span
                    title={label}
                    className="block truncate text-xs font-medium text-muted-foreground"
                >
                    {label}
                </span>
                <span
                    title={value}
                    className={cn(
                        "mt-1 block truncate font-display font-bold tabular-nums",
                        valueClassName ?? "text-xl sm:text-2xl",
                    )}
                >
                    {value}
                </span>
                <span
                    title={hint}
                    className="mt-0.5 block truncate text-[11px] text-muted-foreground"
                >
                    {hint}
                </span>
            </span>
            <span
                className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none",
                    iconClass,
                )}
            >
                <Icon aria-hidden="true" className="size-5" />
            </span>
        </button>
    );
}

function IdRow({
    label,
    value,
    copyKey,
    copiedKey,
    onCopy,
}: {
    label: string;
    value?: string;
    copyKey: string;
    copiedKey: string | null;
    onCopy: (key: string, value?: string) => void;
}) {
    const copied = copiedKey === copyKey;
    return (
        <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 first:border-t-0 first:pt-0">
            <div className="min-w-0 flex-1">
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <p
                    title={value || undefined}
                    className="mt-0.5 truncate font-mono text-xs font-medium text-foreground"
                >
                    {value || "—"}
                </p>
            </div>
            {value && (
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title={copied ? "Copied" : "Copy"}
                    aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
                    className="size-8 shrink-0 rounded-lg"
                    onClick={() => onCopy(copyKey, value)}
                >
                    {copied ? (
                        <Check
                            aria-hidden="true"
                            className="size-3.5 text-primary"
                        />
                    ) : (
                        <Copy aria-hidden="true" className="size-3.5" />
                    )}
                </Button>
            )}
        </div>
    );
}

function AdminReviewsSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading reviews...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between gap-2.5 rounded-2xl bg-card p-3 shadow-xs ring-1 ring-foreground/10"
                        >
                            <div className="min-w-0 flex-1 space-y-2">
                                <Skeleton className="h-3 w-20" />
                                <Skeleton className="h-6 w-14" />
                                <Skeleton className="h-3 w-24" />
                            </div>
                            <Skeleton className="size-10 shrink-0 rounded-xl" />
                        </div>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_11rem]">
                            <Skeleton className="h-10 rounded-xl" />
                            <Skeleton className="h-10 rounded-xl" />
                        </div>
                        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 7 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-7 w-20 rounded-full"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="overflow-hidden rounded-2xl shadow-xs">
                    <div className="border-b border-border bg-muted/45 px-4 py-3">
                        <Skeleton className="h-3 w-28" />
                    </div>
                    <div className="divide-y divide-border">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={index}
                                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
                            >
                                <div className="flex min-w-0 flex-1 items-start gap-4">
                                    <div className="space-y-1.5">
                                        <Skeleton className="h-3.5 w-24" />
                                        <Skeleton className="h-3 w-12" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-full max-w-md" />
                                        <Skeleton className="h-3 w-3/4 max-w-sm" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-8 w-20 rounded-lg" />
                                    <Skeleton className="size-8 rounded-lg" />
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default function AdminReviewsPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const [selectedReview, setSelectedReview] = useState<AdminReview | null>(
        null,
    );
    const [pendingDelete, setPendingDelete] = useState<AdminReview | null>(
        null,
    );
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const reviewsQuery = useQuery({
        queryKey: ["admin", "reviews"],
        queryFn: () => bffGet<{ reviews: AdminReview[] }>("/admin/reviews"),
    });

    const deleteMutation = useMutation({
        mutationFn: (reviewId: string) => bffDelete(`/reviews/${reviewId}`),
        onSuccess: (_data, reviewId) => {
            toast.success("Review deleted.");
            setPendingDelete(null);
            setCopiedKey(null);
            setSelectedReview((current) =>
                current && current._id === reviewId ? null : current,
            );
            void queryClient.invalidateQueries({
                queryKey: ["admin", "reviews"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["reviews"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allReviews = useMemo(
        () => reviewsQuery.data?.reviews ?? [],
        [reviewsQuery.data?.reviews],
    );

    const stats = useMemo(() => {
        const total = allReviews.length;
        if (!total) {
            return {
                total: 0,
                average: "0.0",
                fiveStar: 0,
                lowRating: 0,
                withComment: 0,
            };
        }
        let sum = 0;
        let fiveStar = 0;
        let lowRating = 0;
        let withComment = 0;
        for (const review of allReviews) {
            sum += review.rating || 0;
            if (review.rating === 5) fiveStar += 1;
            if (review.rating >= 1 && review.rating <= 2) lowRating += 1;
            if (review.comment?.trim()) withComment += 1;
        }
        return {
            total,
            average: (sum / total).toFixed(1),
            fiveStar,
            lowRating,
            withComment,
        };
    }, [allReviews]);

    const ratingCounts = useMemo<Record<RatingFilter, number>>(() => {
        const counts: Record<RatingFilter, number> = {
            all: allReviews.length,
            "5": 0,
            "4": 0,
            "3": 0,
            "2": 0,
            "1": 0,
            low: 0,
        };
        for (const review of allReviews) {
            if (review.rating >= 1 && review.rating <= 5) {
                counts[String(review.rating) as StarKey] += 1;
            }
            if (review.rating >= 1 && review.rating <= 2) {
                counts.low += 1;
            }
        }
        return counts;
    }, [allReviews]);

    const filteredReviews = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered = allReviews.filter((review) => {
            if (ratingFilter === "low") {
                if (review.rating < 1 || review.rating > 2) return false;
            } else if (
                ratingFilter !== "all" &&
                String(review.rating) !== ratingFilter
            ) {
                return false;
            }
            if (q) {
                const hay = [
                    review.comment,
                    review.orderId,
                    review.reviewerId,
                    review.sellerId,
                    review.listingId,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return [...filtered].sort((a, b) => {
            if (sortBy === "lowest") return a.rating - b.rating;
            if (sortBy === "highest") return b.rating - a.rating;
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return timeB - timeA;
        });
    }, [allReviews, search, ratingFilter, sortBy]);

    const hasActiveFilters =
        Boolean(search.trim()) ||
        ratingFilter !== "all" ||
        sortBy !== "newest";

    function resetFilters() {
        setSearch("");
        setRatingFilter("all");
        setSortBy("newest");
    }

    function openReview(review: AdminReview) {
        setCopiedKey(null);
        setSelectedReview(review);
    }

    async function copyValue(key: string, value?: string) {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            window.setTimeout(
                () =>
                    setCopiedKey((current) =>
                        current === key ? null : current,
                    ),
                1600,
            );
        } catch {
            // Clipboard unavailable
        }
    }

    const summaryCards: Array<SummaryCardConfig & { key: string }> = [
        {
            key: "total",
            label: "Total reviews",
            value: formatCount(stats.total),
            hint: `${formatCount(stats.withComment)} with comments`,
            icon: MessageSquareText,
            iconClass: "bg-primary/10 text-primary",
            active: ratingFilter === "all" && sortBy === "newest",
            onClick: () => {
                setRatingFilter("all");
                setSortBy("newest");
            },
        },
        {
            key: "average",
            label: "Average rating",
            value: `${stats.average} / 5`,
            valueClassName: "text-base sm:text-lg",
            hint:
                sortBy === "highest"
                    ? "Sorted highest rated"
                    : "Click to sort highest",
            icon: Star,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: ratingFilter === "all" && sortBy === "highest",
            onClick: () => {
                setRatingFilter("all");
                setSortBy("highest");
            },
        },
        {
            key: "five",
            label: "5-star reviews",
            value: formatCount(stats.fiveStar),
            hint:
                stats.total > 0
                    ? `${Math.round((stats.fiveStar / stats.total) * 100)}% of all reviews`
                    : "No reviews yet",
            icon: Star,
            iconClass: "bg-primary/10 text-primary",
            active: ratingFilter === "5",
            onClick: () => setRatingFilter("5"),
        },
        {
            key: "low",
            label: "Low ratings (1-2)",
            value: formatCount(stats.lowRating),
            hint:
                stats.lowRating > 0
                    ? "Needs moderation attention"
                    : "No low ratings",
            icon: AlertTriangle,
            iconClass: "bg-destructive/10 text-destructive",
            active: ratingFilter === "low",
            onClick: () => setRatingFilter("low"),
        },
    ];

    const selectedComment = selectedReview?.comment?.trim() ?? "";

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Manage reviews"
                    description="Moderate buyer feedback submitted after delivered orders."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={reviewsQuery.isFetching}
                        onClick={() => void reviewsQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                reviewsQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/orders" />}
                    >
                        <ShoppingBag aria-hidden="true" />
                        View orders
                    </Button>
                </DashboardPageHeader>

                {reviewsQuery.isLoading ? (
                    <AdminReviewsSkeleton />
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
                                Could not load reviews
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
                ) : (
                    <>
                        <section
                            aria-label="Review summary"
                            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                        >
                            {summaryCards.map(
                                ({ key, ...card }, index) => (
                                    <Reveal
                                        key={key}
                                        delay={index * 0.04}
                                        className="min-w-0"
                                    >
                                        <SummaryCard {...card} />
                                    </Reveal>
                                ),
                            )}
                        </section>

                        <Reveal delay={0.2} className="min-w-0">
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="space-y-3 p-4">
                                    <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-center">
                                        <div className="relative min-w-0">
                                            <Search
                                                aria-hidden="true"
                                                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <Input
                                                value={search}
                                                onChange={(e) =>
                                                    setSearch(e.target.value)
                                                }
                                                suppressHydrationWarning
                                                placeholder="Search comment, order ID, reviewer, seller, or listing ID..."
                                                aria-label="Search reviews"
                                                className="h-10 rounded-xl pl-9 pr-9"
                                            />
                                            {search && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear search"
                                                    onClick={() => setSearch("")}
                                                    className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                </button>
                                            )}
                                        </div>

                                        <select
                                            value={sortBy}
                                            onChange={(e) =>
                                                setSortBy(
                                                    e.target
                                                        .value as SortOption,
                                                )
                                            }
                                            aria-label="Sort reviews"
                                            className="h-10 w-full cursor-pointer rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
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

                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-10 w-full rounded-xl sm:w-auto"
                                                onClick={resetFilters}
                                            >
                                                <RotateCcw
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Reset
                                            </Button>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 xl:flex-row xl:items-center xl:justify-between">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Rating
                                            </span>
                                            {RATING_FILTERS.map((item) => {
                                                const isActive =
                                                    ratingFilter ===
                                                    item.value;
                                                return (
                                                    <button
                                                        key={item.value}
                                                        type="button"
                                                        aria-pressed={isActive}
                                                        onClick={() =>
                                                            setRatingFilter(
                                                                item.value,
                                                            )
                                                        }
                                                        className={cn(
                                                            "inline-flex cursor-pointer items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                                            isActive
                                                                ? "border-primary bg-primary text-primary-foreground"
                                                                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                                        )}
                                                    >
                                                        {item.label}
                                                        <span
                                                            className={cn(
                                                                "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                                                                isActive
                                                                    ? "bg-primary-foreground/20 text-primary-foreground"
                                                                    : item.value ===
                                                                          "low" &&
                                                                      ratingCounts.low >
                                                                          0
                                                                      ? "bg-destructive/15 text-destructive"
                                                                      : "bg-muted text-muted-foreground",
                                                            )}
                                                        >
                                                            {
                                                                ratingCounts[
                                                                    item.value
                                                                ]
                                                            }
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <p className="shrink-0 text-xs font-medium text-muted-foreground">
                                            Showing{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    filteredReviews.length,
                                                )}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    allReviews.length,
                                                )}
                                            </span>{" "}
                                            reviews
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredReviews.length === 0 ? (
                            <Reveal delay={0.24} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <MessageSquareText
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allReviews.length === 0
                                            ? "No reviews yet"
                                            : "No matching reviews"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allReviews.length === 0
                                            ? "Reviews appear here after buyers confirm delivery and submit feedback."
                                            : "Try adjusting your search or star rating filter."}
                                    </p>
                                    {hasActiveFilters && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="mt-4 h-9 rounded-xl"
                                            onClick={resetFilters}
                                        >
                                            Clear filters
                                        </Button>
                                    )}
                                </div>
                            </Reveal>
                        ) : (
                            <Reveal
                                delay={0.24}
                                className="min-w-0 space-y-3"
                            >
                                {/* Desktop table */}
                                <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Buyer reviews with star rating,
                                                comment, order ID, submission
                                                date, and moderation actions.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Rating
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Comment
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Order
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Submitted
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3 text-right"
                                                    >
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {filteredReviews.map(
                                                    (review) => (
                                                        <tr
                                                            key={review._id}
                                                            onClick={() =>
                                                                openReview(
                                                                    review,
                                                                )
                                                            }
                                                            className="cursor-pointer transition-colors hover:bg-muted/30 focus-within:bg-muted/20"
                                                        >
                                                            <td className="whitespace-nowrap px-4 py-3">
                                                                <div className="flex items-center gap-2">
                                                                    <StarRow
                                                                        rating={
                                                                            review.rating
                                                                        }
                                                                    />
                                                                    <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                                                                        {
                                                                            review.rating
                                                                        }
                                                                        /5
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="max-w-md px-4 py-3">
                                                                {review.comment?.trim() ? (
                                                                    <p className="line-clamp-2 text-sm leading-6 text-foreground">
                                                                        {
                                                                            review.comment
                                                                        }
                                                                    </p>
                                                                ) : (
                                                                    <span className="text-xs italic text-muted-foreground">
                                                                        No
                                                                        comment
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                                                                {shortId(
                                                                    review.orderId,
                                                                )}
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <CalendarDays
                                                                        aria-hidden="true"
                                                                        className="size-3.5"
                                                                    />
                                                                    {formatDate(
                                                                        review.createdAt,
                                                                    )}
                                                                </span>
                                                            </td>
                                                            <td
                                                                className="px-4 py-3"
                                                                onClick={(
                                                                    event,
                                                                ) =>
                                                                    event.stopPropagation()
                                                                }
                                                            >
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-8 rounded-lg"
                                                                        onClick={() =>
                                                                            openReview(
                                                                                review,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Eye
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                        View
                                                                    </Button>
                                                                    <Button
                                                                        size="icon"
                                                                        variant="destructive"
                                                                        className="size-8 shrink-0 rounded-lg"
                                                                        aria-label={`Delete review for order ${shortId(review.orderId)}`}
                                                                        title="Delete review"
                                                                        disabled={
                                                                            deleteMutation.isPending
                                                                        }
                                                                        onClick={() =>
                                                                            setPendingDelete(
                                                                                review,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>

                                {/* Mobile cards */}
                                <div className="grid gap-3 md:hidden">
                                    {filteredReviews.map((review) => (
                                        <Card
                                            key={review._id}
                                            className="rounded-2xl shadow-xs"
                                        >
                                            <CardContent className="space-y-3 p-3.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex min-w-0 items-center gap-2">
                                                        <StarRow
                                                            rating={
                                                                review.rating
                                                            }
                                                        />
                                                        <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                                                            {review.rating}/5
                                                        </span>
                                                    </div>
                                                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        {formatDate(
                                                            review.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                {review.comment?.trim() ? (
                                                    <p className="line-clamp-3 text-sm leading-6 text-foreground">
                                                        {review.comment}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs italic text-muted-foreground">
                                                        No comment provided.
                                                    </p>
                                                )}

                                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="font-mono">
                                                        Order{" "}
                                                        {shortId(
                                                            review.orderId,
                                                        )}
                                                    </span>
                                                    <span className="truncate font-mono text-[11px]">
                                                        Reviewer{" "}
                                                        {shortId(
                                                            review.reviewerId,
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-9 flex-1 rounded-xl"
                                                        onClick={() =>
                                                            openReview(review)
                                                        }
                                                    >
                                                        <Eye
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        View details
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="destructive"
                                                        className="size-9 shrink-0 rounded-xl"
                                                        aria-label={`Delete review for order ${shortId(review.orderId)}`}
                                                        title="Delete review"
                                                        disabled={
                                                            deleteMutation.isPending
                                                        }
                                                        onClick={() =>
                                                            setPendingDelete(
                                                                review,
                                                            )
                                                        }
                                                    >
                                                        <Trash2
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* Review Details Sheet */}
                <Sheet
                    open={Boolean(selectedReview)}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedReview(null);
                            setCopiedKey(null);
                        }
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[30rem]"
                        >
                            {selectedReview && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Review details
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-0.5 font-mono text-xs text-muted-foreground">
                                                {shortId(selectedReview._id)}{" "}
                                                ·{" "}
                                                {formatDate(
                                                    selectedReview.createdAt,
                                                )}
                                            </DialogPrimitive.Description>
                                        </div>
                                        <SheetClose
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label="Close review drawer"
                                                    className="size-8 shrink-0 rounded-full"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </Button>
                                            }
                                        />
                                    </div>

                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-muted/15 p-5">
                                        {/* Rating hero */}
                                        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                        Overall rating
                                                    </p>
                                                    <p className="mt-1 font-display text-3xl font-bold text-foreground tabular-nums">
                                                        {
                                                            selectedReview.rating
                                                        }
                                                        <span className="ml-1 text-base font-medium text-muted-foreground">
                                                            / 5
                                                        </span>
                                                    </p>
                                                    <div className="mt-2">
                                                        <StarRow
                                                            rating={
                                                                selectedReview.rating
                                                            }
                                                            size="md"
                                                        />
                                                    </div>
                                                </div>
                                                <RatingBadge
                                                    rating={
                                                        selectedReview.rating
                                                    }
                                                />
                                            </div>
                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <CalendarDays
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    {formatDateTime(
                                                        selectedReview.createdAt,
                                                    )}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MessageSquareText
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    {selectedComment
                                                        ? `${selectedComment.length} characters`
                                                        : "No comment"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Comment */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Buyer comment
                                            </h3>
                                            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                                                {selectedComment ? (
                                                    <p className="whitespace-pre-wrap text-sm leading-7 text-foreground">
                                                        {
                                                            selectedReview.comment
                                                        }
                                                    </p>
                                                ) : (
                                                    <p className="text-sm italic text-muted-foreground">
                                                        No comment text was
                                                        provided.
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Linked records */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Linked records
                                            </h3>
                                            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                                                <div className="space-y-3">
                                                    <IdRow
                                                        label="Order ID"
                                                        value={
                                                            selectedReview.orderId
                                                        }
                                                        copyKey="order"
                                                        copiedKey={copiedKey}
                                                        onCopy={copyValue}
                                                    />
                                                    <IdRow
                                                        label="Listing ID"
                                                        value={
                                                            selectedReview.listingId
                                                        }
                                                        copyKey="listing"
                                                        copiedKey={copiedKey}
                                                        onCopy={copyValue}
                                                    />
                                                    <IdRow
                                                        label="Reviewer ID"
                                                        value={
                                                            selectedReview.reviewerId
                                                        }
                                                        copyKey="reviewer"
                                                        copiedKey={copiedKey}
                                                        onCopy={copyValue}
                                                    />
                                                    <IdRow
                                                        label="Seller ID"
                                                        value={
                                                            selectedReview.sellerId
                                                        }
                                                        copyKey="seller"
                                                        copiedKey={copiedKey}
                                                        onCopy={copyValue}
                                                    />
                                                    <IdRow
                                                        label="Review ID"
                                                        value={
                                                            selectedReview._id
                                                        }
                                                        copyKey="review"
                                                        copiedKey={copiedKey}
                                                        onCopy={copyValue}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                        <p className="mb-2 text-center text-[11px] leading-4 text-muted-foreground">
                                            Permanently removes this review
                                            from the marketplace.
                                        </p>
                                        <Button
                                            variant="destructive"
                                            className="h-10 w-full rounded-xl font-semibold"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                setPendingDelete(selectedReview)
                                            }
                                        >
                                            <Trash2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            Delete review
                                        </Button>
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </SheetPortal>
                </Sheet>

                {/* Delete confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingDelete)}
                    onOpenChange={(open) => {
                        if (!open && !deleteMutation.isPending) {
                            setPendingDelete(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingDelete && (
                                <>
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                            <Trash2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Delete this review?
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                This permanently removes the
                                                review from the database and
                                                cannot be undone.
                                            </DialogPrimitive.Description>
                                        </div>
                                    </div>

                                    <div className="mt-4 space-y-2 rounded-xl border border-border bg-muted/35 p-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <StarRow
                                                rating={pendingDelete.rating}
                                            />
                                            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                                                {pendingDelete.rating}/5
                                            </span>
                                        </div>
                                        {pendingDelete.comment?.trim() ? (
                                            <p className="line-clamp-3 text-sm leading-6 text-foreground">
                                                &ldquo;
                                                {pendingDelete.comment.trim()}
                                                &rdquo;
                                            </p>
                                        ) : (
                                            <p className="text-sm italic text-muted-foreground">
                                                No comment text provided.
                                            </p>
                                        )}
                                        <p className="font-mono text-[11px] text-muted-foreground">
                                            Order{" "}
                                            {shortId(pendingDelete.orderId)}
                                        </p>
                                    </div>

                                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                setPendingDelete(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-10 rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                deleteMutation.mutate(
                                                    pendingDelete._id,
                                                )
                                            }
                                        >
                                            {deleteMutation.isPending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Trash2
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {deleteMutation.isPending
                                                ? "Deleting..."
                                                : "Confirm delete"}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </DialogPrimitive.Popup>
                    </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
            </main>
        </MotionConfig>
    );
}
