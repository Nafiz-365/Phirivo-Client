"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowUpDown,
    CalendarDays,
    ExternalLink,
    Eye,
    Images,
    Loader2,
    MapPin,
    PackageOpen,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffDelete, bffGet } from "@/lib/server-api";
import { formatBdt } from "@/lib/profile";
import type { Listing, ListingListResponse } from "@/lib/listings";
import { cn } from "@/lib/utils";

type ListingFilter = "all" | "live" | "pending" | "sold" | "rejected";
type ListingSort = "newest" | "price-desc" | "price-asc" | "views-desc";

interface ListingStatusMeta {
    filter: Exclude<ListingFilter, "all">;
    label: string;
    badgeClass: string;
    hint: string;
    hintClass: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FILTER_ORDER: ListingFilter[] = [
    "all",
    "live",
    "pending",
    "sold",
    "rejected",
];

const FILTER_LABELS: Record<ListingFilter, string> = {
    all: "All",
    live: "Live",
    pending: "In review",
    sold: "Sold",
    rejected: "Needs changes",
};

const SORT_OPTIONS: Array<{ value: ListingSort; label: string }> = [
    { value: "newest", label: "Newest first" },
    { value: "views-desc", label: "Most viewed" },
    { value: "price-desc", label: "Price: high to low" },
    { value: "price-asc", label: "Price: low to high" },
];

const CONDITION_LABELS: Record<Listing["condition"], string> = {
    new: "New",
    "like-new": "Like new",
    used: "Used",
    refurbished: "Refurbished",
};

function formatListingDate(dateStr?: string) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function timeValue(dateStr?: string) {
    if (!dateStr) return 0;
    const time = new Date(dateStr).getTime();
    return Number.isFinite(time) ? time : 0;
}

function listingStatusMeta(status: Listing["status"]): ListingStatusMeta {
    switch (status) {
        case "approved":
        case "active":
            return {
                filter: "live",
                label: status === "approved" ? "Live" : "Active",
                badgeClass: "border-primary/25 bg-primary/5 text-primary",
                hint: "Visible to buyers in the marketplace and on your storefront.",
                hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
            };
        case "pending":
            return {
                filter: "pending",
                label: "In review",
                badgeClass:
                    "border-accent/40 bg-accent/10 text-accent-foreground",
                hint: "Awaiting admin review. You can still update the details.",
                hintClass:
                    "bg-accent/10 text-accent-foreground ring-1 ring-accent/20",
            };
        case "rejected":
            return {
                filter: "rejected",
                label: "Needs changes",
                badgeClass:
                    "border-destructive/25 bg-destructive/10 text-destructive",
                hint: "Rejected by an admin. Review the details and update the listing.",
                hintClass:
                    "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
            };
        case "sold":
            return {
                filter: "sold",
                label: "Sold",
                badgeClass: "border-border bg-muted text-muted-foreground",
                hint: "Marked as sold. This listing is hidden from buyers.",
                hintClass:
                    "bg-muted/60 text-muted-foreground ring-1 ring-border",
            };
    }
}

function ListingToolbar({
    search,
    onSearchChange,
    activeFilter,
    onFilterChange,
    counts,
    sortBy,
    onSortChange,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    activeFilter: ListingFilter;
    onFilterChange: (value: ListingFilter) => void;
    counts: Record<ListingFilter, number>;
    sortBy: ListingSort;
    onSortChange: (value: ListingSort) => void;
}) {
    return (
        <Card className="rounded-2xl shadow-xs">
            <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-sm">
                        <label
                            htmlFor="seller-listings-search"
                            className="sr-only"
                        >
                            Search listings
                        </label>
                        <Search
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            id="seller-listings-search"
                            type="text"
                            inputMode="search"
                            autoComplete="off"
                            value={search}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            placeholder="Search title, category, or location"
                            className="h-10 rounded-xl bg-background pl-9 pr-10"
                        />
                        {search && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => onSearchChange("")}
                                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                <X aria-hidden="true" className="size-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="relative w-full md:w-auto">
                        <label
                            htmlFor="seller-listings-sort"
                            className="sr-only"
                        >
                            Sort listings
                        </label>
                        <ArrowUpDown
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        />
                        <select
                            id="seller-listings-sort"
                            value={sortBy}
                            onChange={(event) =>
                                onSortChange(
                                    event.target.value as ListingSort,
                                )
                            }
                            className="h-10 w-full cursor-pointer rounded-xl border border-border bg-background pl-9 pr-3 text-sm font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 md:w-48"
                        >
                            {SORT_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div
                    role="group"
                    aria-label="Filter listings by status"
                    className="flex flex-wrap items-center gap-1.5"
                >
                    {FILTER_ORDER.map((filter) => {
                        const isActive = activeFilter === filter;
                        const count = counts[filter];
                        return (
                            <button
                                key={filter}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => onFilterChange(filter)}
                                className={cn(
                                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                    isActive
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background text-muted-foreground hover:border-primary/25 hover:bg-muted/60 hover:text-foreground",
                                )}
                            >
                                {FILTER_LABELS[filter]}
                                <span
                                    className={cn(
                                        "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                                        isActive
                                            ? "bg-primary-foreground/15 text-primary-foreground"
                                            : "bg-muted text-muted-foreground",
                                    )}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

function ListingCard({
    listing,
    onRemove,
}: {
    listing: Listing;
    onRemove: (listing: Listing) => void;
}) {
    const meta = listingStatusMeta(listing.status);
    const isSold = listing.status === "sold";
    const canViewPublic = listing.status === "approved";
    const editHref = `/dashboard/seller/listings/${listing._id}/edit`;
    const image = listing.images?.[0] || "/file.svg";
    const imageCount = listing.images?.length ?? 0;
    const title = listing.title?.trim() || "Untitled listing";
    const conditionLabel = CONDITION_LABELS[listing.condition] || "Used";
    const views = Number(listing.views) || 0;

    return (
        <Card className="group h-full gap-0 overflow-hidden rounded-2xl py-0 shadow-xs transition-shadow duration-200 hover:shadow-md">
            <div className="flex flex-1 flex-col sm:flex-row">
                <div className="relative shrink-0 overflow-hidden bg-muted sm:w-44 lg:w-48">
                    <Link
                        href={editHref}
                        aria-label={`Edit ${title}`}
                        className="relative block aspect-[16/10] sm:aspect-auto sm:h-full sm:min-h-48"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
                        />
                    </Link>
                    <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold capitalize text-foreground shadow-xs backdrop-blur-sm">
                        {conditionLabel}
                    </span>
                    {imageCount > 1 && (
                        <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-xs backdrop-blur-sm">
                            <Images aria-hidden="true" className="size-3" />
                            {imageCount}
                        </span>
                    )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "h-6 rounded-full px-2.5",
                                        meta.badgeClass,
                                    )}
                                >
                                    {meta.label}
                                </Badge>
                                {listing.isFeatured && (
                                    <Badge
                                        variant="secondary"
                                        className="h-6 rounded-full px-2.5"
                                    >
                                        Featured
                                    </Badge>
                                )}
                            </div>
                            <h2 className="mt-2 line-clamp-2 font-display text-base font-bold leading-snug sm:text-lg">
                                <Link
                                    href={editHref}
                                    className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                >
                                    {title}
                                </Link>
                            </h2>
                        </div>
                        <p
                            title={formatBdt(listing.price)}
                            className="shrink-0 font-display text-base font-bold tabular-nums text-primary sm:text-lg"
                        >
                            {formatBdt(listing.price)}
                        </p>
                    </div>

                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/80">
                            {listing.category?.name || "Uncategorized"}
                        </span>
                        {listing.location && (
                            <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex min-w-0 items-center gap-1">
                                    <MapPin
                                        aria-hidden="true"
                                        className="size-3 shrink-0"
                                    />
                                    <span className="truncate">
                                        {listing.location}
                                    </span>
                                </span>
                            </>
                        )}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <Eye aria-hidden="true" className="size-3.5" />
                            <span className="tabular-nums">{views}</span>
                            {views === 1 ? "view" : "views"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Listed {formatListingDate(listing.createdAt)}
                        </span>
                    </div>

                    <p
                        className={cn(
                            "mt-3 rounded-lg px-2.5 py-1.5 text-[11px] font-medium leading-5",
                            meta.hintClass,
                        )}
                    >
                        {meta.hint}
                    </p>

                    <div className="mt-auto pt-4">
                        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                            {isSold ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled
                                    title="Sold listings cannot be edited."
                                >
                                    <Pencil
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    Edit
                                </Button>
                            ) : (
                                <Button
                                    nativeButton={false}
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    render={<Link href={editHref} />}
                                    aria-label={`Edit ${title}`}
                                >
                                    <Pencil
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    Edit
                                </Button>
                            )}
                            {canViewPublic && (
                                <Button
                                    nativeButton={false}
                                    variant="ghost"
                                    size="sm"
                                    className="h-9 rounded-xl text-muted-foreground hover:text-foreground"
                                    render={
                                        <Link
                                            href={`/listings/${listing._id}`}
                                            target="_blank"
                                        />
                                    }
                                    aria-label={`View ${title} in marketplace`}
                                >
                                    <ExternalLink
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    View
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="ml-auto h-9 rounded-xl"
                                aria-label={`Remove ${title}`}
                                onClick={() => onRemove(listing)}
                            >
                                <Trash2
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                                Remove
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

function ListingsLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-4"
        >
            <span className="sr-only">Loading your listings...</span>
            <div aria-hidden="true" className="space-y-4">
                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <Skeleton className="h-10 w-full rounded-xl md:max-w-sm" />
                            <Skeleton className="h-10 w-full rounded-xl md:w-48" />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-7 w-20 rounded-full"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Skeleton className="h-4 w-44" />

                <div className="grid gap-4 xl:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Card
                            key={index}
                            className="gap-0 overflow-hidden rounded-2xl py-0 shadow-xs"
                        >
                            <div className="flex flex-col sm:flex-row">
                                <Skeleton className="aspect-[16/10] w-full rounded-none sm:aspect-auto sm:min-h-48 sm:w-44 lg:w-48" />
                                <div className="flex-1 space-y-3 p-4 sm:p-5">
                                    <div className="flex items-center justify-between gap-3">
                                        <Skeleton className="h-6 w-20 rounded-full" />
                                        <Skeleton className="h-5 w-24" />
                                    </div>
                                    <Skeleton className="h-5 w-2/3" />
                                    <Skeleton className="h-4 w-1/2" />
                                    <div className="flex gap-3">
                                        <Skeleton className="h-4 w-20" />
                                        <Skeleton className="h-4 w-28" />
                                    </div>
                                    <Skeleton className="h-7 w-full rounded-lg" />
                                    <div className="flex gap-2 pt-1">
                                        <Skeleton className="h-9 w-20 rounded-xl" />
                                        <Skeleton className="h-9 w-20 rounded-xl" />
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SellerListingsPageContent() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const deepLinkListingId = searchParams.get("listing");
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState<ListingFilter>("all");
    const [sortBy, setSortBy] = useState<ListingSort>("newest");
    const [removeTarget, setRemoveTarget] = useState<Listing | null>(null);
    const [seenDeepLinkListingId, setSeenDeepLinkListingId] = useState<
        string | null
    >(null);
    const deepLinkHandledRef = useRef<string | null>(null);

    if (deepLinkListingId !== seenDeepLinkListingId) {
        setSeenDeepLinkListingId(deepLinkListingId);
        if (deepLinkListingId) {
            setSearch("");
            setActiveFilter("all");
        }
    }

    const listingsQuery = useQuery({
        queryKey: ["listings", "mine"],
        queryFn: () =>
            bffGet<ListingListResponse>("/listings/mine?limit=50"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) =>
            bffDelete<{ listing: Listing }>(`/listings/${id}`),
        onSuccess: (_data, id) => {
            queryClient.setQueryData<ListingListResponse>(
                ["listings", "mine"],
                (current) => {
                    if (!current) return current;
                    return {
                        ...current,
                        listings: current.listings.filter(
                            (item) => item._id !== id,
                        ),
                        total: Math.max(0, current.total - 1),
                    };
                },
            );
            setRemoveTarget(null);
            toast.success("Listing removed.");
            void queryClient.invalidateQueries({
                queryKey: ["listings", "mine"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "seller", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const listings = useMemo(
        () => listingsQuery.data?.listings ?? [],
        [listingsQuery.data?.listings],
    );
    const deepLinkListing = useMemo(
        () =>
            deepLinkListingId
                ? (listings.find(
                      (listing) => listing._id === deepLinkListingId,
                  ) ?? null)
                : null,
        [deepLinkListingId, listings],
    );
    const normalizedSearch = search.trim().toLowerCase();
    const trimmedSearch = search.trim();

    const counts = useMemo(() => {
        const result: Record<ListingFilter, number> = {
            all: listings.length,
            live: 0,
            pending: 0,
            sold: 0,
            rejected: 0,
        };
        for (const listing of listings) {
            result[listingStatusMeta(listing.status).filter] += 1;
        }
        return result;
    }, [listings]);

    const filteredListings = useMemo(() => {
        const filtered = listings.filter((listing) => {
            const meta = listingStatusMeta(listing.status);
            if (activeFilter !== "all" && meta.filter !== activeFilter) {
                return false;
            }
            if (!normalizedSearch) return true;
            const haystack = [
                listing.title,
                listing.category?.name,
                listing.location,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return haystack.includes(normalizedSearch);
        });

        return filtered.sort((left, right) => {
            if (sortBy === "price-desc") {
                return (
                    right.price - left.price ||
                    timeValue(right.createdAt) - timeValue(left.createdAt)
                );
            }
            if (sortBy === "price-asc") {
                return (
                    left.price - right.price ||
                    timeValue(right.createdAt) - timeValue(left.createdAt)
                );
            }
            if (sortBy === "views-desc") {
                return (
                    (Number(right.views) || 0) -
                        (Number(left.views) || 0) ||
                    timeValue(right.createdAt) - timeValue(left.createdAt)
                );
            }
            return timeValue(right.createdAt) - timeValue(left.createdAt);
        });
    }, [activeFilter, listings, normalizedSearch, sortBy]);

    const hasActiveFilters = Boolean(trimmedSearch) || activeFilter !== "all";
    const isRefreshing = listingsQuery.isFetching;

    function clearFilters() {
        setSearch("");
        setActiveFilter("all");
    }

    const clearDeepLinkParam = useCallback(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("listing");
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, {
            scroll: false,
        });
    }, [pathname, router, searchParams]);

    useEffect(() => {
        if (!deepLinkListingId) {
            deepLinkHandledRef.current = null;
            return;
        }
        if (listingsQuery.isLoading) return;
        if (!deepLinkListing) {
            if (deepLinkHandledRef.current !== deepLinkListingId) {
                deepLinkHandledRef.current = deepLinkListingId;
                toast.error("That listing could not be found.");
                clearDeepLinkParam();
            }
            return;
        }
        const frame = window.requestAnimationFrame(() => {
            document
                .getElementById(`seller-listing-${deepLinkListingId}`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        const timer = window.setTimeout(() => {
            clearDeepLinkParam();
        }, 2600);
        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        };
    }, [
        clearDeepLinkParam,
        deepLinkListing,
        deepLinkListingId,
        listingsQuery.isLoading,
    ]);

    function requestRemove(listing: Listing) {
        deleteMutation.reset();
        setRemoveTarget(listing);
    }

    const hasListings = listings.length > 0;

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller inventory"
                    title="My Listings"
                    description="Manage inventory, track performance, and keep listings ready for buyers."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={isRefreshing}
                        onClick={() => void listingsQuery.refetch()}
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
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={
                            <Link href="/dashboard/seller/listings/create" />
                        }
                    >
                        <Plus aria-hidden="true" />
                        Create listing
                    </Button>
                </DashboardPageHeader>

                {listingsQuery.isLoading ? (
                    <ListingsLoadingSkeleton />
                ) : listingsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load your listings
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={isRefreshing}
                                onClick={() => void listingsQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        isRefreshing && "animate-spin",
                                    )}
                                />
                                Try again
                            </Button>
                        </CardContent>
                    </Card>
                ) : !hasListings ? (
                    <Card className="rounded-2xl border-dashed shadow-xs">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:py-16">
                            <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                                <PackageOpen
                                    aria-hidden="true"
                                    className="size-6"
                                />
                            </span>
                            <CardTitle className="mt-4 font-display text-xl">
                                No listings yet
                            </CardTitle>
                            <CardDescription className="mt-2 max-w-sm">
                                Create your first listing for admin review.
                                Approved listings appear on your storefront and
                                in the marketplace.
                            </CardDescription>
                            <Button
                                nativeButton={false}
                                size="sm"
                                variant="accent"
                                className="mt-5 h-10 rounded-xl"
                                render={
                                    <Link href="/dashboard/seller/listings/create" />
                                }
                            >
                                <Plus aria-hidden="true" />
                                Create listing
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.05,
                                ease: EASE_OUT,
                            }}
                        >
                            <ListingToolbar
                                search={search}
                                onSearchChange={setSearch}
                                activeFilter={activeFilter}
                                onFilterChange={setActiveFilter}
                                counts={counts}
                                sortBy={sortBy}
                                onSortChange={setSortBy}
                            />
                        </motion.div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                                aria-live="polite"
                                className="text-sm text-muted-foreground"
                            >
                                Showing{" "}
                                <span className="font-semibold text-foreground">
                                    {filteredListings.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground">
                                    {listings.length}
                                </span>{" "}
                                {listings.length === 1
                                    ? "listing"
                                    : "listings"}
                                {activeFilter !== "all" && (
                                    <>
                                        {" "}
                                        ·{" "}
                                        <span className="font-medium text-foreground">
                                            {FILTER_LABELS[activeFilter]}
                                        </span>
                                    </>
                                )}
                                {trimmedSearch && (
                                    <>
                                        {" "}
                                        matching{" "}
                                        <span className="font-medium text-foreground">
                                            “{trimmedSearch}”
                                        </span>
                                    </>
                                )}
                            </p>
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 rounded-lg text-primary"
                                    onClick={clearFilters}
                                >
                                    Clear filters
                                </Button>
                            )}
                        </div>

                        {filteredListings.length ? (
                            <section
                                aria-label="Your listings"
                                className="grid gap-4 xl:grid-cols-2"
                            >
                                {filteredListings.map((listing, index) => (
                                    <motion.div
                                        key={listing._id}
                                        id={`seller-listing-${listing._id}`}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: 0.3,
                                            delay: Math.min(index, 5) * 0.03,
                                            ease: EASE_OUT,
                                        }}
                                        className={cn(
                                            "min-w-0 scroll-mt-24 rounded-2xl transition-shadow duration-200",
                                            deepLinkListing?._id ===
                                                listing._id &&
                                                "ring-2 ring-primary ring-offset-2 ring-offset-background",
                                        )}
                                    >
                                        <ListingCard
                                            listing={listing}
                                            onRemove={requestRemove}
                                        />
                                    </motion.div>
                                ))}
                            </section>
                        ) : (
                            <Card className="rounded-2xl border-dashed shadow-xs">
                                <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <Search
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <CardTitle className="mt-4 font-display text-lg">
                                        No listings match
                                    </CardTitle>
                                    <CardDescription className="mt-1.5 max-w-sm">
                                        Try a different search, status filter,
                                        or sort option.
                                    </CardDescription>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="mt-5 h-9 rounded-xl"
                                        onClick={clearFilters}
                                    >
                                        Clear filters
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </>
                )}

                <DialogPrimitive.Root
                    open={Boolean(removeTarget)}
                    onOpenChange={(open) => {
                        if (!open && !deleteMutation.isPending) {
                            setRemoveTarget(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {removeTarget && (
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
                                                Remove this listing?
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                <span className="font-medium text-foreground">
                                                    {removeTarget.title ||
                                                        "This listing"}
                                                </span>{" "}
                                                will be removed from your
                                                inventory and the marketplace.
                                                Existing order history will
                                                stay intact.
                                            </DialogPrimitive.Description>
                                        </div>
                                    </div>
                                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                setRemoveTarget(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-10 rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() => {
                                                if (!removeTarget) return;
                                                deleteMutation.mutate(
                                                    removeTarget._id,
                                                );
                                            }}
                                        >
                                            {deleteMutation.isPending ? (
                                                <Loader2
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
                                                ? "Removing..."
                                                : "Remove listing"}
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

export default function SellerListingsPage() {
    return (
        <Suspense fallback={null}>
            <SellerListingsPageContent />
        </Suspense>
    );
}
