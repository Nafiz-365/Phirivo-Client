"use client";

import {
    Suspense,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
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
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { CopyableValueRow } from "@/components/dashboard/CopyableValueRow";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
    SidebarPanel,
    useSidebarSelection,
} from "@/components/dashboard/SidebarPanel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet, bffPatch } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type ListingStatus = "pending" | "approved" | "rejected" | "sold" | "active";
type StatusFilter =
    | "all"
    | "pending"
    | "approved"
    | "rejected"
    | "sold"
    | "featured";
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

interface SummaryCardConfig {
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    iconClass: string;
    active: boolean;
    onClick: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "sold", label: "Sold" },
    { value: "featured", label: "Featured" },
];

const FALLBACK_IMAGE = "/file.svg";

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

function formatCount(value: number) {
    return (Number.isFinite(value) ? value : 0).toLocaleString("en-BD");
}

function formatPrice(value: number) {
    return `${(Number.isFinite(value) ? value : 0).toLocaleString("en-BD")} BDT`;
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

function sellerName(listing: AdminListing) {
    return (
        listing.seller?.businessName ||
        listing.seller?.name ||
        "Unknown seller"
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
        <Badge variant="outline" className="gap-1 capitalize">
            <Package aria-hidden="true" className="size-3" />
            {status}
        </Badge>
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
                <span className="block truncate text-xs font-medium text-muted-foreground">
                    {label}
                </span>
                <span className="mt-1 block truncate font-display text-xl font-bold tabular-nums sm:text-2xl">
                    {formatCount(value)}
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

function AdminListingsSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading listings...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className={cn(
                                "flex items-center justify-between gap-2.5 rounded-2xl bg-card p-3 shadow-xs ring-1 ring-foreground/10",
                                index === 4 && "col-span-2 sm:col-span-1",
                            )}
                        >
                            <div className="min-w-0 flex-1 space-y-2">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="h-6 w-12" />
                                <Skeleton className="h-3 w-20" />
                            </div>
                            <Skeleton className="size-10 shrink-0 rounded-xl" />
                        </div>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Skeleton className="h-10 flex-1 rounded-xl" />
                            <Skeleton className="h-10 w-40 rounded-xl" />
                        </div>
                        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 6 }).map((_, index) => (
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
                                <div className="flex min-w-0 items-center gap-3">
                                    <Skeleton className="size-12 shrink-0 rounded-xl" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-40" />
                                        <Skeleton className="h-3 w-52" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-5 w-16 rounded-lg" />
                                    <Skeleton className="h-5 w-20 rounded-lg" />
                                    <Skeleton className="h-8 w-20 rounded-lg" />
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

function AdminListingsPageContent() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const deepLinkListingId = searchParams.get("listing");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const sidebar = useSidebarSelection<AdminListing>();
    const { openWith, handleOpenChange } = sidebar;
    const selectedListing = sidebar.item;
    const selectedListingId = selectedListing?._id ?? null;
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [seenSelectedListingId, setSeenSelectedListingId] = useState<
        string | null
    >(null);
    const [pendingReject, setPendingReject] = useState<PendingReject | null>(
        null,
    );

    if (selectedListingId !== seenSelectedListingId) {
        setSeenSelectedListingId(selectedListingId);
        setActiveImageIndex(0);
    }
    const [seenDeepLinkListingId, setSeenDeepLinkListingId] = useState<
        string | null
    >(null);
    const deepLinkHandledRef = useRef<string | null>(null);
    const deepLinkActiveRef = useRef(false);

    if (deepLinkListingId !== seenDeepLinkListingId) {
        setSeenDeepLinkListingId(deepLinkListingId);
        if (deepLinkListingId) {
            setSearch("");
            setStatusFilter("all");
            setSortBy("newest");
        }
    }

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
            sidebar.setItem((current) =>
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
            sidebar.setItem((current) =>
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

    useEffect(() => {
        if (!deepLinkListingId) {
            if (deepLinkActiveRef.current) {
                deepLinkActiveRef.current = false;
                handleOpenChange(false);
            }
            deepLinkHandledRef.current = null;
            return;
        }
        if (listingsQuery.isLoading) return;
        if (deepLinkHandledRef.current === deepLinkListingId) return;
        deepLinkHandledRef.current = deepLinkListingId;
        const listing = allListings.find(
            (item) => item._id === deepLinkListingId,
        );
        if (!listing) {
            toast.error("That listing could not be found.");
            return;
        }
        deepLinkActiveRef.current = true;
        openWith(listing);
    }, [
        allListings,
        deepLinkListingId,
        handleOpenChange,
        listingsQuery.isLoading,
        openWith,
    ]);

    function clearDeepLinkParam() {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("listing");
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, {
            scroll: false,
        });
    }

    function handleSidebarOpenChange(nextOpen: boolean) {
        handleOpenChange(nextOpen);
        if (!nextOpen && deepLinkActiveRef.current) {
            deepLinkActiveRef.current = false;
            clearDeepLinkParam();
        }
    }

    const counts = useMemo(() => {
        let pending = 0;
        let approved = 0;
        let rejected = 0;
        let sold = 0;
        let featured = 0;
        for (const item of allListings) {
            if (item.status === "pending") pending += 1;
            if (item.status === "approved" || item.status === "active") {
                approved += 1;
            }
            if (item.status === "rejected") rejected += 1;
            if (item.status === "sold") sold += 1;
            if (item.isFeatured) featured += 1;
        }
        return {
            total: allListings.length,
            pending,
            approved,
            rejected,
            sold,
            featured,
        };
    }, [allListings]);

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        pending: counts.pending,
        approved: counts.approved,
        rejected: counts.rejected,
        sold: counts.sold,
        featured: counts.featured,
    };

    const filteredListings = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered = allListings.filter((item) => {
            if (statusFilter === "featured") {
                if (!item.isFeatured) return false;
            } else if (statusFilter === "approved") {
                if (item.status !== "approved" && item.status !== "active") {
                    return false;
                }
            } else if (
                statusFilter !== "all" &&
                item.status !== statusFilter
            ) {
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
        openWith(listing);
    }

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
        setSortBy("newest");
    }

    const summaryCards: Array<SummaryCardConfig & { key: StatusFilter }> = [
        {
            key: "all",
            label: "Total listings",
            value: counts.total,
            hint: "All marketplace listings",
            icon: Package,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
        },
        {
            key: "pending",
            label: "Pending review",
            value: counts.pending,
            hint:
                counts.pending > 0
                    ? "Awaiting moderation"
                    : "Queue is clear",
            icon: Clock,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "pending",
            onClick: () => setStatusFilter("pending"),
        },
        {
            key: "approved",
            label: "Approved",
            value: counts.approved,
            hint: "Live on marketplace",
            icon: CheckCircle2,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "approved",
            onClick: () => setStatusFilter("approved"),
        },
        {
            key: "featured",
            label: "Featured",
            value: counts.featured,
            hint: "Promoted on home",
            icon: Star,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "featured",
            onClick: () => setStatusFilter("featured"),
        },
        {
            key: "rejected",
            label: "Rejected",
            value: counts.rejected,
            hint:
                counts.rejected > 0
                    ? "Hidden from buyers"
                    : "No rejected listings",
            icon: XCircle,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "rejected",
            onClick: () => setStatusFilter("rejected"),
        },
    ];

    const selectedImages = selectedListing?.images?.length
        ? selectedListing.images
        : [FALLBACK_IMAGE];
    const safeActiveImageIndex = Math.min(
        activeImageIndex,
        selectedImages.length - 1,
    );
    const mainPreviewImage =
        selectedImages[safeActiveImageIndex] || selectedImages[0];

    const approvePending =
        statusMutation.isPending &&
        statusMutation.variables?.action === "approved";

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Manage listings"
                    description="Inspect full listing details and seller info before approving, rejecting, or featuring listings."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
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
                    <Button
                        nativeButton={false}
                        size="sm"
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/sellers" />}
                    >
                        <Store aria-hidden="true" />
                        Review sellers
                    </Button>
                </DashboardPageHeader>

                {listingsQuery.isLoading ? (
                    <AdminListingsSkeleton />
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
                                Could not load listings
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={listingsQuery.isFetching}
                                onClick={() => void listingsQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        listingsQuery.isFetching &&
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
                            aria-label="Listing summary"
                            className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
                        >
                            {summaryCards.map(
                                ({ key, ...card }, index) => (
                                    <Reveal
                                        key={key}
                                        delay={index * 0.04}
                                        className={cn(
                                            "min-w-0",
                                            index === summaryCards.length - 1 &&
                                                "col-span-2 sm:col-span-1",
                                        )}
                                    >
                                        <SummaryCard {...card} />
                                    </Reveal>
                                ),
                            )}
                        </section>

                        <Reveal delay={0.24} className="min-w-0">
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
                                                onChange={(e) =>
                                                    setSearch(e.target.value)
                                                }
                                                suppressHydrationWarning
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
                                                setSortBy(
                                                    e.target.value as SortOption,
                                                )
                                            }
                                            aria-label="Sort listings"
                                            className="h-10 cursor-pointer rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                                        >
                                            <option value="newest">
                                                Newest first
                                            </option>
                                            <option value="popularity">
                                                Most viewed
                                            </option>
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

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Status
                                            </span>
                                            {STATUS_FILTERS.map((item) => {
                                                const isActive =
                                                    statusFilter ===
                                                    item.value;
                                                return (
                                                    <button
                                                        key={item.value}
                                                        type="button"
                                                        aria-pressed={isActive}
                                                        onClick={() =>
                                                            setStatusFilter(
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
                                                                          "pending" &&
                                                                      counts.pending >
                                                                          0
                                                                      ? "bg-accent/20 text-accent-foreground"
                                                                      : "bg-muted text-muted-foreground",
                                                            )}
                                                        >
                                                            {
                                                                statusCounts[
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
                                                    filteredListings.length,
                                                )}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    allListings.length,
                                                )}
                                            </span>{" "}
                                            listings
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredListings.length === 0 ? (
                            <Reveal delay={0.28} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <Package
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allListings.length === 0
                                            ? "No listings yet"
                                            : "No matching listings"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allListings.length === 0
                                            ? "Seller listings will appear here for review."
                                            : "Try adjusting your search, status filter, or sort."}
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
                                delay={0.28}
                                className="min-w-0 space-y-3"
                            >
                                {/* Desktop table */}
                                <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Marketplace listings with seller
                                                details, price, moderation
                                                status, submission date, and
                                                review action.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Listing
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Seller
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Price
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Status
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
                                                        Action
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {filteredListings.map((item) => (
                                                    <tr
                                                        key={item._id}
                                                        onClick={() =>
                                                            openReview(item)
                                                        }
                                                        className="cursor-pointer transition-colors hover:bg-muted/30 focus-within:bg-muted/20"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={
                                                                        item
                                                                            .images?.[0] ||
                                                                        FALLBACK_IMAGE
                                                                    }
                                                                    alt=""
                                                                    loading="lazy"
                                                                    className="size-14 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                                />
                                                                <div className="min-w-0 max-w-xs">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <p className="truncate font-semibold text-foreground">
                                                                            {
                                                                                item.title
                                                                            }
                                                                        </p>
                                                                        {item.isFeatured && (
                                                                            <Star
                                                                                aria-label="Featured"
                                                                                className="size-3.5 shrink-0 fill-accent text-accent"
                                                                            />
                                                                        )}
                                                                    </div>
                                                                    <p className="truncate text-xs text-muted-foreground">
                                                                        {item
                                                                            .category
                                                                            ?.name ||
                                                                            "Uncategorized"}
                                                                        {item.location
                                                                            ? ` · ${item.location}`
                                                                            : ""}
                                                                    </p>
                                                                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                        <Eye
                                                                            aria-hidden="true"
                                                                            className="size-3"
                                                                        />
                                                                        <span className="tabular-nums">
                                                                            {formatCount(
                                                                                item.views ??
                                                                                    0,
                                                                            )}
                                                                        </span>
                                                                        views
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex min-w-0 items-center gap-2">
                                                                <Avatar className="size-8 shrink-0">
                                                                    {item
                                                                        .seller
                                                                        ?.image && (
                                                                        <AvatarImage
                                                                            src={
                                                                                item
                                                                                    .seller
                                                                                    .image
                                                                            }
                                                                            alt=""
                                                                        />
                                                                    )}
                                                                    <AvatarFallback className="text-[10px] font-semibold">
                                                                        {getInitials(
                                                                            item
                                                                                .seller
                                                                                ?.name,
                                                                            item
                                                                                .seller
                                                                                ?.email,
                                                                        )}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <div className="min-w-0 max-w-40">
                                                                    <p className="truncate text-xs font-medium text-foreground">
                                                                        {sellerName(
                                                                            item,
                                                                        )}
                                                                    </p>
                                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                                        {item
                                                                            .seller
                                                                            ?.email ||
                                                                            "—"}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                            {formatPrice(
                                                                item.price,
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3">
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                {renderStatusBadge(
                                                                    item.status,
                                                                )}
                                                                {item.isFeatured && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="gap-1 border-accent/40 bg-accent/10 text-accent-foreground"
                                                                    >
                                                                        <Star
                                                                            aria-hidden="true"
                                                                            className="size-3 fill-current"
                                                                        />
                                                                        Featured
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <CalendarDays
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                                {formatDate(
                                                                    item.createdAt,
                                                                )}
                                                            </span>
                                                        </td>
                                                        <td
                                                            className="px-4 py-3"
                                                            onClick={(event) =>
                                                                event.stopPropagation()
                                                            }
                                                        >
                                                            <div className="flex justify-end">
                                                                <Button
                                                                    size="sm"
                                                                    variant={
                                                                        item.status ===
                                                                        "pending"
                                                                            ? "default"
                                                                            : "outline"
                                                                    }
                                                                    className="h-8 rounded-lg"
                                                                    onClick={() =>
                                                                        openReview(
                                                                            item,
                                                                        )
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
                                                            item
                                                                .images?.[0] ||
                                                            FALLBACK_IMAGE
                                                        }
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-20 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="line-clamp-2 font-display text-sm font-semibold leading-snug">
                                                                {item.title}
                                                            </p>
                                                            {item.isFeatured && (
                                                                <Star
                                                                    aria-label="Featured"
                                                                    className="mt-0.5 size-3.5 shrink-0 fill-accent text-accent"
                                                                />
                                                            )}
                                                        </div>
                                                        <p className="mt-1 font-display text-sm font-bold text-primary tabular-nums">
                                                            {formatPrice(
                                                                item.price,
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                            {item.category
                                                                ?.name ||
                                                                "Uncategorized"}
                                                            {item.location
                                                                ? ` · ${item.location}`
                                                                : ""}
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                            {renderStatusBadge(
                                                                item.status,
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5">
                                                        <Store
                                                            aria-hidden="true"
                                                            className="size-3.5 shrink-0"
                                                        />
                                                        <span className="truncate">
                                                            {sellerName(item)}
                                                        </span>
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        {formatDate(
                                                            item.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                <Button
                                                    size="sm"
                                                    variant={
                                                        item.status ===
                                                        "pending"
                                                            ? "default"
                                                            : "outline"
                                                    }
                                                    className="h-9 w-full rounded-xl"
                                                    onClick={() =>
                                                        openReview(item)
                                                    }
                                                >
                                                    <Eye
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    Review listing
                                                </Button>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* Full Listing Review Drawer */}
                <SidebarPanel
                    open={sidebar.open}
                    onOpenChange={handleSidebarOpenChange}
                    onOpenChangeComplete={sidebar.handleOpenChangeComplete}
                    title="Listing review"
                    description="Inspect details before taking moderation action."
                    icon={<Package aria-hidden="true" className="size-5" />}
                    closeLabel="Close review drawer"
                    width="wide"
                    footer={
                        selectedListing &&
                        selectedListing.status !== "sold" ? (
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap gap-2">
                                    {selectedListing.status !== "approved" && (
                                        <Button
                                            className="h-10 flex-1 rounded-xl font-semibold"
                                            disabled={statusMutation.isPending}
                                            onClick={() =>
                                                statusMutation.mutate({
                                                    listing: selectedListing,
                                                    action: "approved",
                                                })
                                            }
                                        >
                                            {approvePending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <CheckCircle2
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {approvePending
                                                ? "Updating..."
                                                : "Approve listing"}
                                        </Button>
                                    )}

                                    {selectedListing.status !== "rejected" && (
                                        <Button
                                            variant="destructive"
                                            className="h-10 flex-1 rounded-xl font-semibold"
                                            disabled={statusMutation.isPending}
                                            onClick={() =>
                                                setPendingReject({
                                                    listing: selectedListing,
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

                                {selectedListing.status === "approved" && (
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-9 flex-1 rounded-xl"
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
                                            {featureMutation.isPending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Star
                                                    aria-hidden="true"
                                                    className={cn(
                                                        "size-4",
                                                        selectedListing.isFeatured &&
                                                            "fill-accent text-accent",
                                                    )}
                                                />
                                            )}
                                            {featureMutation.isPending
                                                ? "Updating..."
                                                : selectedListing.isFeatured
                                                  ? "Unfeature"
                                                  : "Feature on home"}
                                        </Button>

                                        <Button
                                            nativeButton={false}
                                            variant="outline"
                                            size="sm"
                                            className="h-9 flex-1 rounded-xl"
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
                        ) : undefined
                    }
                >
                    {selectedListing && (
                        <>
                                        {/* Gallery */}
                                        <div className="space-y-2.5">
                                            <div className="relative overflow-hidden rounded-2xl border border-border bg-muted">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={mainPreviewImage}
                                                    alt={
                                                        selectedListing.title
                                                    }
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
                                                {selectedImages.length > 1 && (
                                                    <>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="secondary"
                                                            aria-label="Previous image"
                                                            className="absolute top-1/2 left-3 size-8 -translate-y-1/2 rounded-full bg-background/90 shadow-sm backdrop-blur-sm hover:bg-background"
                                                            onClick={() =>
                                                                setActiveImageIndex(
                                                                    (index) =>
                                                                        (index -
                                                                            1 +
                                                                            selectedImages.length) %
                                                                        selectedImages.length,
                                                                )
                                                            }
                                                        >
                                                            <ChevronLeft
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="secondary"
                                                            aria-label="Next image"
                                                            className="absolute top-1/2 right-3 size-8 -translate-y-1/2 rounded-full bg-background/90 shadow-sm backdrop-blur-sm hover:bg-background"
                                                            onClick={() =>
                                                                setActiveImageIndex(
                                                                    (index) =>
                                                                        (index +
                                                                            1) %
                                                                        selectedImages.length,
                                                                )
                                                            }
                                                        >
                                                            <ChevronRight
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </Button>
                                                        <span
                                                            aria-live="polite"
                                                            className="absolute right-3 bottom-3 rounded-full bg-foreground/70 px-2 py-0.5 text-[11px] font-medium text-background tabular-nums"
                                                        >
                                                            {safeActiveImageIndex +
                                                                1}{" "}
                                                            /{" "}
                                                            {
                                                                selectedImages.length
                                                            }
                                                        </span>
                                                    </>
                                                )}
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
                                                                aria-pressed={
                                                                    index ===
                                                                    safeActiveImageIndex
                                                                }
                                                                className={cn(
                                                                    "shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                                                                    index ===
                                                                        safeActiveImageIndex
                                                                        ? "border-primary"
                                                                        : "border-transparent opacity-70 hover:opacity-100",
                                                                )}
                                                            >
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={img}
                                                                    alt=""
                                                                    loading="lazy"
                                                                    className="size-16 object-cover"
                                                                />
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Title & Price */}
                                        <Card className="rounded-2xl py-0 shadow-xs">
                                            <CardContent className="p-4">
                                                <h2 className="font-display text-xl leading-snug font-bold text-foreground">
                                                    {selectedListing.title}
                                                </h2>
                                                <p className="mt-1.5 font-display text-2xl font-bold text-primary tabular-nums">
                                                    {formatPrice(
                                                        selectedListing.price,
                                                    )}
                                                </p>
                                            </CardContent>
                                        </Card>

                                        {/* Key Metadata Grid */}
                                        <Card className="rounded-2xl py-0 text-sm shadow-xs">
                                            <CardContent className="p-4">
                                                <div className="grid grid-cols-2 gap-3">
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
                                                    {formatCount(
                                                        selectedListing.views ??
                                                            0,
                                                    )}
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

                                                <div className="mt-4 border-t border-border/70 pt-3">
                                                    <CopyableValueRow
                                                        label="Listing ID"
                                                        value={
                                                            selectedListing._id
                                                        }
                                                    />
                                                </div>
                                            </CardContent>
                                        </Card>

                                        {/* Description */}
                                        <section className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Description
                                            </h3>
                                            <Card className="rounded-2xl py-0 shadow-xs">
                                                <CardContent className="p-4 text-sm leading-6 text-foreground">
                                                    {selectedListing.description ? (
                                                        <p className="whitespace-pre-wrap">
                                                            {
                                                                selectedListing.description
                                                            }
                                                        </p>
                                                    ) : (
                                                        <p className="italic text-muted-foreground">
                                                            No description
                                                            provided.
                                                        </p>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </section>

                                        {/* Seller Info */}
                                        <section className="space-y-2">
                                            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                <Store
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Seller information
                                            </h3>
                                            <Card className="rounded-2xl py-0 shadow-xs">
                                                <CardContent className="p-4">
                                                    <div className="flex items-center gap-3">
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
                                                                        .seller
                                                                        ?.name,
                                                                    selectedListing
                                                                        .seller
                                                                        ?.email,
                                                                )}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate font-semibold text-foreground">
                                                                {sellerName(
                                                                    selectedListing,
                                                                )}
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {selectedListing
                                                                    .seller
                                                                    ?.email ||
                                                                    "—"}
                                                            </p>
                                                        </div>
                                                        {selectedListing.seller
                                                            ?.sellerStatus && (
                                                            <Badge
                                                                variant="outline"
                                                                className="shrink-0 capitalize"
                                                            >
                                                                {
                                                                    selectedListing
                                                                        .seller
                                                                        .sellerStatus
                                                                }
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <div className="mt-4 border-t border-border/70 pt-3">
                                                        <CopyableValueRow
                                                            label="Seller ID"
                                                            value={
                                                                selectedListing
                                                                    .seller
                                                                    ?._id
                                                            }
                                                        />
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </section>

                        </>
                    )}
                </SidebarPanel>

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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingReject && (
                                <>
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                            <XCircle
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Reject this listing?
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                It will be hidden from the
                                                marketplace and the seller will
                                                receive a rejection
                                                notification.
                                            </DialogPrimitive.Description>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/35 p-3">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={
                                                pendingReject.listing
                                                    .images?.[0] ||
                                                FALLBACK_IMAGE
                                            }
                                            alt=""
                                            className="size-11 shrink-0 rounded-lg border border-border bg-muted object-cover"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-foreground">
                                                {pendingReject.listing.title}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {formatPrice(
                                                    pendingReject.listing.price,
                                                )}
                                                {" · "}
                                                {sellerName(
                                                    pendingReject.listing,
                                                )}
                                            </p>
                                        </div>
                                        <div className="ml-auto hidden shrink-0 sm:block">
                                            {renderStatusBadge(
                                                pendingReject.listing.status,
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 rounded-xl"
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
                                            className="h-10 rounded-xl"
                                            disabled={statusMutation.isPending}
                                            onClick={() =>
                                                statusMutation.mutate({
                                                    listing:
                                                        pendingReject.listing,
                                                    action: "rejected",
                                                })
                                            }
                                        >
                                            {statusMutation.isPending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <XCircle
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {statusMutation.isPending
                                                ? "Rejecting..."
                                                : "Reject listing"}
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

export default function AdminListingsPage() {
    return (
        <Suspense fallback={null}>
            <AdminListingsPageContent />
        </Suspense>
    );
}
