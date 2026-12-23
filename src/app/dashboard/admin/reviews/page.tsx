"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    AlertTriangle,
    CalendarDays,
    Eye,
    MessageSquareText,
    RefreshCw,
    RotateCcw,
    Search,
    Star,
    Trash2,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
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

type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1";
type SortOption = "newest" | "lowest" | "highest";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const RATING_FILTERS: Array<{ value: RatingFilter; label: string }> = [
    { value: "all", label: "All ratings" },
    { value: "5", label: "5 stars" },
    { value: "4", label: "4 stars" },
    { value: "3", label: "3 stars" },
    { value: "2", label: "2 stars" },
    { value: "1", label: "1 star" },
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

function shortId(id?: string) {
    if (!id) return "—";
    return id.length > 8 ? `#${id.slice(-8).toUpperCase()}` : id;
}

function StarRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
    const iconClass = size === "md" ? "size-4" : "size-3.5";
    return (
        <div
            className="inline-flex items-center gap-0.5"
            aria-label={`${rating} out of 5 stars`}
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

    const reviewsQuery = useQuery({
        queryKey: ["admin", "reviews"],
        queryFn: () => bffGet<{ reviews: AdminReview[] }>("/admin/reviews"),
    });

    const deleteMutation = useMutation({
        mutationFn: (reviewId: string) => bffDelete(`/reviews/${reviewId}`),
        onSuccess: (_data, reviewId) => {
            toast.success("Review deleted.");
            setPendingDelete(null);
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
        if (!allReviews.length) {
            return { total: 0, average: "0.0", fiveStar: 0, lowRating: 0 };
        }
        let sum = 0;
        let fiveStar = 0;
        let lowRating = 0;
        for (const r of allReviews) {
            sum += r.rating || 0;
            if (r.rating === 5) fiveStar += 1;
            if (r.rating <= 2) lowRating += 1;
        }
        return {
            total: allReviews.length,
            average: (sum / allReviews.length).toFixed(1),
            fiveStar,
            lowRating,
        };
    }, [allReviews]);

    const filteredReviews = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered = allReviews.filter((r) => {
            if (ratingFilter !== "all" && String(r.rating) !== ratingFilter) {
                return false;
            }
            if (q) {
                const hay = [
                    r.comment,
                    r.orderId,
                    r.reviewerId,
                    r.sellerId,
                    r.listingId,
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

    const summaryCards = [
        { label: "Total reviews", value: stats.total, icon: MessageSquareText },
        { label: "Average rating", value: `${stats.average} / 5`, icon: Star },
        { label: "5-star reviews", value: stats.fiveStar, icon: Star },
        { label: "Low ratings (1-2)", value: stats.lowRating, icon: AlertTriangle },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                    className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
                >
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                            Admin management
                        </p>
                        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                            Manage Reviews
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Moderate buyer feedback submitted after delivered
                            orders.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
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
                </motion.div>

                {/* Summary strip */}
                <section
                    aria-label="Review summary"
                    className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <Card key={label} className="rounded-xl shadow-xs">
                            <CardContent className="flex items-center justify-between gap-2 p-3.5">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-muted-foreground">
                                        {label}
                                    </p>
                                    <p className="mt-0.5 font-display text-xl font-bold tabular-nums sm:text-2xl">
                                        {reviewsQuery.isLoading ? "—" : value}
                                    </p>
                                </div>
                                <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:grid">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                {/* Filter toolbar */}
                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center">
                            <div className="relative flex-1">
                                <Search
                                    aria-hidden="true"
                                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search comment, order ID, reviewer, or listing ID..."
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
                                    setSortBy(e.target.value as SortOption)
                                }
                                aria-label="Sort reviews"
                                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                            >
                                <option value="newest">Newest first</option>
                                <option value="lowest">Lowest rating</option>
                                <option value="highest">Highest rating</option>
                            </select>

                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-10 rounded-xl"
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

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                                {RATING_FILTERS.map((item) => {
                                    const isActive =
                                        ratingFilter === item.value;
                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() =>
                                                setRatingFilter(item.value)
                                            }
                                            className={cn(
                                                "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                                                isActive
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                            )}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
                                Showing{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {filteredReviews.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {allReviews.length}
                                </span>{" "}
                                reviews
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Reviews list */}
                {reviewsQuery.isLoading ? (
                    <div className="space-y-2.5">
                        {Array.from({ length: 5 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-16 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : reviewsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load reviews. Click Refresh to try again.
                        </CardContent>
                    </Card>
                ) : filteredReviews.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <MessageSquareText
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                {hasActiveFilters
                                    ? "No matching reviews"
                                    : "No reviews yet"}
                            </h2>
                            <p className="mt-1 max-w-md text-sm text-muted-foreground">
                                {hasActiveFilters
                                    ? "Try adjusting your search or star rating filter."
                                    : "Reviews appear here after buyers confirm delivery and submit feedback."}
                            </p>
                            {hasActiveFilters && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4 rounded-xl"
                                    onClick={resetFilters}
                                >
                                    Clear filters
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Desktop compact table */}
                        <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            <th className="px-4 py-3">
                                                Rating
                                            </th>
                                            <th className="px-4 py-3">
                                                Comment
                                            </th>
                                            <th className="px-4 py-3">Order</th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3 text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredReviews.map((review) => (
                                            <tr
                                                key={review._id}
                                                onClick={() =>
                                                    setSelectedReview(review)
                                                }
                                                className="cursor-pointer transition-colors hover:bg-muted/30"
                                            >
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <StarRow
                                                            rating={
                                                                review.rating
                                                            }
                                                        />
                                                        <Badge
                                                            variant="outline"
                                                            className="tabular-nums"
                                                        >
                                                            {review.rating}/5
                                                        </Badge>
                                                    </div>
                                                </td>
                                                <td className="max-w-md px-4 py-3">
                                                    <p className="truncate text-sm text-foreground">
                                                        {review.comment || "—"}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                                                    {shortId(review.orderId)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                    {formatDate(
                                                        review.createdAt,
                                                    )}
                                                </td>
                                                <td
                                                    className="px-4 py-3"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 rounded-lg"
                                                            onClick={() =>
                                                                setSelectedReview(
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
                                                            aria-label="Delete review"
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
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>

                        {/* Mobile compact cards */}
                        <div className="grid gap-2.5 md:hidden">
                            {filteredReviews.map((review) => (
                                <Card
                                    key={review._id}
                                    className="rounded-xl shadow-xs"
                                >
                                    <CardContent className="space-y-2.5 p-3.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <StarRow
                                                    rating={review.rating}
                                                />
                                                <span className="text-xs font-semibold tabular-nums">
                                                    {review.rating}/5
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-muted-foreground">
                                                {formatDate(review.createdAt)}
                                            </span>
                                        </div>

                                        <p className="line-clamp-2 text-sm text-foreground">
                                            {review.comment || "—"}
                                        </p>

                                        <div className="flex items-center gap-1.5 border-t border-border pt-2.5">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 flex-1 rounded-lg"
                                                onClick={() =>
                                                    setSelectedReview(review)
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
                                                className="size-8 shrink-0 rounded-lg"
                                                aria-label="Delete review"
                                                disabled={
                                                    deleteMutation.isPending
                                                }
                                                onClick={() =>
                                                    setPendingDelete(review)
                                                }
                                            >
                                                <Trash2
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </>
                )}

                {/* Review Details Sheet */}
                <Sheet
                    open={Boolean(selectedReview)}
                    onOpenChange={(open) => {
                        if (!open) setSelectedReview(null);
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[28rem]"
                        >
                            {selectedReview && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Review details
                                            </DialogPrimitive.Title>
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {shortId(selectedReview._id)}
                                            </p>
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

                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                                        <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/35 p-4">
                                            <StarRow
                                                rating={selectedReview.rating}
                                                size="md"
                                            />
                                            <Badge
                                                variant="outline"
                                                className="font-display text-sm font-bold tabular-nums"
                                            >
                                                {selectedReview.rating} / 5
                                            </Badge>
                                        </div>

                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Comment
                                            </h3>
                                            <div className="rounded-2xl border border-border bg-card p-4 text-sm leading-6 whitespace-pre-wrap text-foreground">
                                                {selectedReview.comment ||
                                                    "No comment text."}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Metadata
                                            </h3>
                                            <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-xs">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Submitted
                                                    </span>
                                                    <span className="font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedReview.createdAt,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                                                    <span className="text-muted-foreground">
                                                        Order ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedReview.orderId ||
                                                            "—"}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Listing ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedReview.listingId ||
                                                            "—"}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Reviewer ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedReview.reviewerId ||
                                                            "—"}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Seller ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedReview.sellerId ||
                                                            "—"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingDelete && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        Delete this review?
                                    </DialogPrimitive.Title>
                                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                        &ldquo;{pendingDelete.comment}&rdquo;
                                    </p>
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        This permanently removes the review from
                                        the database.
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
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
                                            className="rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                deleteMutation.mutate(
                                                    pendingDelete._id,
                                                )
                                            }
                                        >
                                            {deleteMutation.isPending
                                                ? "Deleting..."
                                                : "Delete review"}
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
