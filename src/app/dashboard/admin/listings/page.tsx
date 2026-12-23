"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    CalendarDays,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    MapPin,
    Package,
    RefreshCw,
    RotateCcw,
    Search,
    Star,
    Store,
    Tag,
    X,
    XCircle,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { bffGet, bffPatch } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type ListingStatus = "pending" | "approved" | "rejected" | "sold" | "active";
type StatusFilter = "all" | ListingStatus;
type SortOption = "newest" | "popularity" | "priceAsc" | "priceDesc";

interface AdminListing {
    _id: string;
    title: string;
    description?: string;
    images?: string[];
    price: number;
    condition?: string;
    location?: string;
    status: ListingStatus;
    isFeatured?: boolean;
    views?: number;
    createdAt?: string;
    updatedAt?: string;
    category?: { _id: string; name?: string };
    seller?: {
        _id: string;
        name?: string;
        email?: string;
        image?: string | null;
        businessName?: string;
        sellerStatus?: string;
    };
}

interface PendingReject {
    listing: AdminListing;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "sold", label: "Sold" },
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

function getInitials(name?: string, email?: string) {
    const src = (name || email || "S").trim();
    return (
        src
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() || "S"
    );
}

function renderStatusBadge(status: ListingStatus) {
    if (status === "approved" || status === "active") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-primary/25 bg-primary/5 capitalize text-primary"
            >
                <CheckCircle2 aria-hidden="true" className="size-3" />
                {status}
            </Badge>
        );
    }
    if (status === "pending") {
        return (
            <Badge
                variant="secondary"
                className="gap-1 border border-accent/30 bg-accent/15 capitalize text-accent-foreground"
            >
                <Clock aria-hidden="true" className="size-3" />
                Pending
            </Badge>
        );
    }
    if (status === "rejected") {
        return (
            <Badge variant="destructive" className="gap-1 capitalize">
                <XCircle aria-hidden="true" className="size-3" />
                Rejected
            </Badge>
        );
    }
    return (
        <Badge variant="outline" className="capitalize">
            {status}
        </Badge>
    );
}

export default function AdminListingsPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const [selectedListing, setSelectedListing] = useState<AdminListing | null>(
        null,
    );
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [pendingReject, setPendingReject] = useState<PendingReject | null>(
        null,
    );

    const listingsQuery = useQuery({
        queryKey: ["admin", "listings"],
        queryFn: () => bffGet<{ listings: AdminListing[] }>("/admin/listings"),
    });

    const statusMutation = useMutation({
        mutationFn: ({
            listing,
            action,
        }: {
            listing: AdminListing;
            action: "approved" | "rejected";
        }) => bffPatch(`/listings/${listing._id}/status`, { status: action }),
        onSuccess: (_data, variables) => {
            toast.success(
                variables.action === "approved"
                    ? "Listing approved and published."
                    : "Listing rejected.",
            );
            setPendingReject(null);
            setSelectedListing((current) =>
                current && current._id === variables.listing._id
                    ? { ...current, status: variables.action }
                    : current,
            );
            void queryClient.invalidateQueries({
                queryKey: ["admin", "listings"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["listings"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const featureMutation = useMutation({
        mutationFn: ({
            listingId,
            isFeatured,
        }: {
            listingId: string;
            isFeatured: boolean;
        }) => bffPatch(`/listings/${listingId}/feature`, { isFeatured }),
        onSuccess: (_data, variables) => {
            toast.success(
                variables.isFeatured
                    ? "Listing added to featured."
                    : "Listing removed from featured.",
            );
            setSelectedListing((current) =>
                current && current._id === variables.listingId
                    ? { ...current, isFeatured: variables.isFeatured }
                    : current,
            );
            void queryClient.invalidateQueries({
                queryKey: ["admin", "listings"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["listings", "featured"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allListings = useMemo(
        () => listingsQuery.data?.listings ?? [],
        [listingsQuery.data?.listings],
    );

    const counts = useMemo(() => {
        let pending = 0;
        let approved = 0;
        let rejected = 0;
        let featured = 0;
        for (const item of allListings) {
            if (item.status === "pending") pending += 1;
            if (item.status === "approved" || item.status === "active") {
                approved += 1;
            }
            if (item.status === "rejected") rejected += 1;
            if (item.isFeatured) featured += 1;
        }
        return {
            total: allListings.length,
            pending,
            approved,
            rejected,
            featured,
        };
    }, [allListings]);

    const filteredListings = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered = allListings.filter((item) => {
            if (statusFilter !== "all" && item.status !== statusFilter) {
                return false;
            }
            if (q) {
                const hay = [
                    item.title,
                    item.description,
                    item.location,
                    item.category?.name,
                    item.seller?.name,
                    item.seller?.businessName,
                    item.seller?.email,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return [...filtered].sort((a, b) => {
            if (sortBy === "priceAsc") return a.price - b.price;
            if (sortBy === "priceDesc") return b.price - a.price;
            if (sortBy === "popularity") return (b.views || 0) - (a.views || 0);
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return timeB - timeA;
        });
    }, [allListings, search, statusFilter, sortBy]);

    const hasActiveFilters =
        Boolean(search.trim()) ||
        statusFilter !== "all" ||
        sortBy !== "newest";

    function openReview(listing: AdminListing) {
        setActiveImageIndex(0);
        setSelectedListing(listing);
    }

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
        setSortBy("newest");
    }

    const summaryCards = [
        { label: "Total listings", value: counts.total, icon: Package },
        { label: "Pending review", value: counts.pending, icon: Clock },
        { label: "Approved", value: counts.approved, icon: CheckCircle2 },
        { label: "Featured", value: counts.featured, icon: Star },
        { label: "Rejected", value: counts.rejected, icon: XCircle },
    ];

    const selectedImages = selectedListing?.images?.length
        ? selectedListing.images
        : ["/file.svg"];
    const mainPreviewImage =
        selectedImages[activeImageIndex] || selectedImages[0];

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
                            Manage Listings
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Inspect full listing details and seller info before
                            approving or rejecting.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
                        disabled={listingsQuery.isFetching}
                        onClick={() => void listingsQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                listingsQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                </motion.div>

                {/* Summary stats */}
                <section
                    aria-label="Listing summary"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <Card key={label} className="rounded-2xl shadow-xs">
                            <CardContent className="p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {label}
                                    </span>
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4 text-primary/70"
                                    />
                                </div>
                                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                                    {listingsQuery.isLoading ? "—" : value}
                                </p>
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
                                    placeholder="Search by title, seller, category, or location..."
                                    aria-label="Search listings"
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
                                aria-label="Sort listings"
                                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                            >
                                <option value="newest">Newest first</option>
                                <option value="popularity">Most viewed</option>
                                <option value="priceAsc">
                                    Price: low to high
                                </option>
                                <option value="priceDesc">
                                    Price: high to low
                                </option>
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
                                {STATUS_FILTERS.map((item) => {
                                    const isActive =
                                        statusFilter === item.value;
                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() =>
                                                setStatusFilter(item.value)
                                            }
                                            className={cn(
                                                "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                                                isActive
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                            )}
                                        >
                                            {item.label}
                                            {item.value === "pending" &&
                                                counts.pending > 0 && (
                                                    <span
                                                        className={cn(
                                                            "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                                            isActive
                                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                                : "bg-accent/20 text-accent-foreground",
                                                        )}
                                                    >
                                                        {counts.pending}
                                                    </span>
                                                )}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
                                Showing{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {filteredListings.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {allListings.length}
                                </span>{" "}
                                listings
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Listings view */}
                {listingsQuery.isLoading ? (
                    <div className="space-y-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-20 w-full rounded-2xl"
                            />
                        ))}
                    </div>
                ) : listingsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load listings. Click Refresh to try again.
                        </CardContent>
                    </Card>
                ) : filteredListings.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <Package
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                No matching listings
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Try changing your search or status filter.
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
                        {/* Desktop table */}
                        <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            <th className="px-4 py-3">
                                                Listing
                                            </th>
                                            <th className="px-4 py-3">
                                                Seller
                                            </th>
                                            <th className="px-4 py-3">Price</th>
                                            <th className="px-4 py-3">
                                                Status
                                            </th>
                                            <th className="px-4 py-3">
                                                Submitted
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredListings.map((item) => (
                                            <tr
                                                key={item._id}
                                                onClick={() => openReview(item)}
                                                className="cursor-pointer transition-colors hover:bg-muted/35"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img
                                                            src={
                                                                item
                                                                    .images?.[0] ||
                                                                "/file.svg"
                                                            }
                                                            alt=""
                                                            className="size-12 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                        />
                                                        <div className="min-w-0 max-w-xs">
                                                            <div className="flex items-center gap-1.5">
                                                                <p className="truncate font-semibold text-foreground">
                                                                    {item.title}
                                                                </p>
                                                                {item.isFeatured && (
                                                                    <Star
                                                                        aria-label="Featured"
                                                                        className="size-3.5 shrink-0 fill-accent text-accent"
                                                                    />
                                                                )}
                                                            </div>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {item.category
                                                                    ?.name ||
                                                                    "Uncategorized"}
                                                                {item.location
                                                                    ? ` · ${item.location}`
                                                                    : ""}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="max-w-44 truncate text-xs font-medium text-foreground">
                                                        {item.seller
                                                            ?.businessName ||
                                                            item.seller?.name ||
                                                            "—"}
                                                    </p>
                                                    <p className="max-w-44 truncate text-[11px] text-muted-foreground">
                                                        {item.seller?.email ||
                                                            ""}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                    {item.price.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </td>
                                                <td className="px-4 py-3">
                                                    {renderStatusBadge(
                                                        item.status,
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                    {formatDate(item.createdAt)}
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
                                                            variant={
                                                                item.status ===
                                                                "pending"
                                                                    ? "default"
                                                                    : "outline"
                                                            }
                                                            className="rounded-lg"
                                                            onClick={() =>
                                                                openReview(item)
                                                            }
                                                        >
                                                            <Eye
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            Review
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>

                        {/* Mobile cards */}
                        <div className="grid gap-3 md:hidden">
                            {filteredListings.map((item) => (
                                <Card
                                    key={item._id}
                                    className="rounded-2xl shadow-xs"
                                >
                                    <CardContent className="space-y-3 p-3.5">
                                        <div className="flex gap-3">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={
                                                    item.images?.[0] ||
                                                    "/file.svg"
                                                }
                                                alt=""
                                                className="size-16 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="line-clamp-1 font-display text-sm font-semibold">
                                                        {item.title}
                                                    </p>
                                                    {item.isFeatured && (
                                                        <Star
                                                            aria-label="Featured"
                                                            className="size-3.5 shrink-0 fill-accent text-accent"
                                                        />
                                                    )}
                                                </div>
                                                <p className="mt-0.5 font-display text-sm font-bold text-primary tabular-nums">
                                                    {item.price.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </p>
                                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                    {renderStatusBadge(
                                                        item.status,
                                                    )}
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {item.seller
                                                            ?.businessName ||
                                                            item.seller?.name ||
                                                            ""}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            size="sm"
                                            variant={
                                                item.status === "pending"
                                                    ? "default"
                                                    : "outline"
                                            }
                                            className="w-full rounded-xl"
                                            onClick={() => openReview(item)}
                                        >
                                            <Eye
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Review details
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </>
                )}

                {/* Full Listing Review Drawer (shadcn Sheet) */}
                <Sheet
                    open={Boolean(selectedListing)}
                    onOpenChange={(open) => {
                        if (!open) setSelectedListing(null);
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[34rem]"
                        >
                            {selectedListing && (
                                <>
                                    {/* Drawer Header */}
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="truncate font-display text-lg font-bold">
                                                Listing review
                                            </DialogPrimitive.Title>
                                            <p className="text-xs text-muted-foreground">
                                                Inspect details before taking
                                                moderation action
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

                                    {/* Scrollable Details Body */}
                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                                        {/* Gallery */}
                                        <div className="space-y-2.5">
                                            <div className="relative overflow-hidden rounded-2xl border border-border bg-muted">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={mainPreviewImage}
                                                    alt={selectedListing.title}
                                                    className="aspect-16/10 w-full object-cover"
                                                />
                                                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                                    {renderStatusBadge(
                                                        selectedListing.status,
                                                    )}
                                                    {selectedListing.isFeatured && (
                                                        <Badge className="gap-1 bg-accent text-accent-foreground">
                                                            <Star
                                                                aria-hidden="true"
                                                                className="size-3 fill-current"
                                                            />
                                                            Featured
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>

                                            {selectedImages.length > 1 && (
                                                <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-1">
                                                    {selectedImages.map(
                                                        (img, index) => (
                                                            <button
                                                                key={`${img}-${index}`}
                                                                type="button"
                                                                onClick={() =>
                                                                    setActiveImageIndex(
                                                                        index,
                                                                    )
                                                                }
                                                                aria-label={`View image ${index + 1}`}
                                                                className={cn(
                                                                    "shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all",
                                                                    index ===
                                                                        activeImageIndex
                                                                        ? "border-primary"
                                                                        : "border-transparent opacity-70 hover:opacity-100",
                                                                )}
                                                            >
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={img}
                                                                    alt=""
                                                                    className="size-16 object-cover"
                                                                />
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Title & Price */}
                                        <div>
                                            <h2 className="font-display text-xl font-bold leading-snug text-foreground">
                                                {selectedListing.title}
                                            </h2>
                                            <p className="mt-1.5 font-display text-2xl font-bold text-primary tabular-nums">
                                                {selectedListing.price.toLocaleString(
                                                    "en-BD",
                                                )}{" "}
                                                BDT
                                            </p>
                                        </div>

                                        {/* Key Metadata Grid */}
                                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-muted/35 p-4 text-sm">
                                            <div className="space-y-0.5">
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <Tag
                                                        aria-hidden="true"
                                                        className="size-3"
                                                    />
                                                    Category
                                                </p>
                                                <p className="font-medium">
                                                    {selectedListing.category
                                                        ?.name ||
                                                        "Uncategorized"}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Condition
                                                </p>
                                                <p className="font-medium capitalize">
                                                    {(
                                                        selectedListing.condition ||
                                                        "used"
                                                    ).replace("-", " ")}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <MapPin
                                                        aria-hidden="true"
                                                        className="size-3"
                                                    />
                                                    Location
                                                </p>
                                                <p className="font-medium">
                                                    {selectedListing.location ||
                                                        "—"}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <Eye
                                                        aria-hidden="true"
                                                        className="size-3"
                                                    />
                                                    Views
                                                </p>
                                                <p className="font-medium tabular-nums">
                                                    {selectedListing.views ?? 0}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <CalendarDays
                                                        aria-hidden="true"
                                                        className="size-3"
                                                    />
                                                    Submitted
                                                </p>
                                                <p className="font-medium">
                                                    {formatDate(
                                                        selectedListing.createdAt,
                                                    )}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Last updated
                                                </p>
                                                <p className="font-medium">
                                                    {formatDate(
                                                        selectedListing.updatedAt,
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Description
                                            </h3>
                                            <div className="rounded-2xl border border-border bg-card p-4 text-sm leading-6 whitespace-pre-wrap text-foreground">
                                                {selectedListing.description ||
                                                    "No description provided."}
                                            </div>
                                        </div>

                                        {/* Seller Info */}
                                        <div className="space-y-2">
                                            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                <Store
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Seller information
                                            </h3>
                                            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
                                                <Avatar className="size-10 shrink-0">
                                                    {selectedListing.seller
                                                        ?.image && (
                                                        <AvatarImage
                                                            src={
                                                                selectedListing
                                                                    .seller
                                                                    .image
                                                            }
                                                            alt=""
                                                        />
                                                    )}
                                                    <AvatarFallback>
                                                        {getInitials(
                                                            selectedListing
                                                                .seller?.name,
                                                            selectedListing
                                                                .seller?.email,
                                                        )}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-semibold text-foreground">
                                                        {selectedListing.seller
                                                            ?.businessName ||
                                                            selectedListing
                                                                .seller?.name ||
                                                            "Unknown seller"}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {selectedListing.seller
                                                            ?.email || "—"}
                                                    </p>
                                                </div>
                                                {selectedListing.seller
                                                    ?.sellerStatus && (
                                                    <Badge
                                                        variant="outline"
                                                        className="capitalize"
                                                    >
                                                        {
                                                            selectedListing
                                                                .seller
                                                                .sellerStatus
                                                        }
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Sticky Decision Footer */}
                                    <div className="shrink-0 space-y-2.5 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                        <div className="flex flex-wrap gap-2">
                                            {selectedListing.status !==
                                                "approved" &&
                                                selectedListing.status !==
                                                    "sold" && (
                                                    <Button
                                                        className="h-10 flex-1 rounded-xl font-semibold"
                                                        disabled={
                                                            statusMutation.isPending
                                                        }
                                                        onClick={() =>
                                                            statusMutation.mutate(
                                                                {
                                                                    listing:
                                                                        selectedListing,
                                                                    action: "approved",
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <CheckCircle2
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                        {statusMutation.isPending
                                                            ? "Updating..."
                                                            : "Approve listing"}
                                                    </Button>
                                                )}

                                            {selectedListing.status !==
                                                "rejected" &&
                                                selectedListing.status !==
                                                    "sold" && (
                                                    <Button
                                                        variant="destructive"
                                                        className="h-10 flex-1 rounded-xl font-semibold"
                                                        disabled={
                                                            statusMutation.isPending
                                                        }
                                                        onClick={() =>
                                                            setPendingReject({
                                                                listing:
                                                                    selectedListing,
                                                            })
                                                        }
                                                    >
                                                        <XCircle
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                        Reject listing
                                                    </Button>
                                                )}
                                        </div>

                                        {selectedListing.status ===
                                            "approved" && (
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="flex-1 rounded-xl"
                                                    disabled={
                                                        featureMutation.isPending
                                                    }
                                                    onClick={() =>
                                                        featureMutation.mutate({
                                                            listingId:
                                                                selectedListing._id,
                                                            isFeatured:
                                                                !selectedListing.isFeatured,
                                                        })
                                                    }
                                                >
                                                    <Star
                                                        aria-hidden="true"
                                                        className={cn(
                                                            "size-4",
                                                            selectedListing.isFeatured &&
                                                                "fill-accent text-accent",
                                                        )}
                                                    />
                                                    {selectedListing.isFeatured
                                                        ? "Unfeature"
                                                        : "Feature on home"}
                                                </Button>

                                                <Button
                                                    nativeButton={false}
                                                    variant="outline"
                                                    size="sm"
                                                    className="flex-1 rounded-xl"
                                                    render={
                                                        <Link
                                                            href={`/listings/${selectedListing._id}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                        />
                                                    }
                                                >
                                                    <ExternalLink
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    View live page
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </SheetPortal>
                </Sheet>

                {/* Reject confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingReject)}
                    onOpenChange={(open) => {
                        if (!open && !statusMutation.isPending) {
                            setPendingReject(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingReject && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        Reject this listing?
                                    </DialogPrimitive.Title>
                                    <p className="mt-1.5 text-sm font-medium text-foreground">
                                        {pendingReject.listing.title}
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        It will be hidden from the marketplace
                                        and the seller will receive a rejection
                                        notification.
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
                                            disabled={statusMutation.isPending}
                                            onClick={() =>
                                                setPendingReject(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="rounded-xl"
                                            disabled={statusMutation.isPending}
                                            onClick={() =>
                                                statusMutation.mutate({
                                                    listing:
                                                        pendingReject.listing,
                                                    action: "rejected",
                                                })
                                            }
                                        >
                                            {statusMutation.isPending
                                                ? "Rejecting..."
                                                : "Confirm reject"}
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
