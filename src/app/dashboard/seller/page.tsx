"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    CheckCircle2,
    Circle,
    Clock,
    DollarSign,
    ExternalLink,
    Link2,
    Package,
    PackageOpen,
    Plus,
    RefreshCw,
    ShoppingBag,
    Store,
    Truck,
    type LucideIcon,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ShopBannerVisual } from "@/components/shop/ShopBannerVisual";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useMyProfile } from "@/hooks/use-profile";
import { formatBdt, getInitials, type MyProfile } from "@/lib/profile";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface SellerDashboardStats {
    totalListings: number;
    listingStatuses: Array<{ _id: string; count: number }>;
    totalOrders: number;
    totalRevenue: number;
    pendingShipments: number;
    recentOrders: Array<{
        _id: string;
        listingTitle: string;
        listingImage?: string;
        amount: number;
        status: string;
        paymentStatus: string;
        createdAt?: string;
        buyerName?: string;
    }>;
    monthlyTrends: Array<{
        _id: string;
        orders: number;
        revenue: number;
    }>;
}

interface SummaryCardConfig {
    label: string;
    value: string | number;
    hint: string;
    icon: LucideIcon;
    href: string;
    highlight?: boolean;
}

interface ActionItem {
    key: string;
    label: string;
    description: string;
    href: string;
    icon: LucideIcon;
    iconClass: string;
    count?: number;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LISTING_STATUS_ORDER = ["live", "pending", "sold", "rejected"];
const LISTING_STATUS_LABELS: Record<string, string> = {
    live: "Live",
    pending: "In review",
    sold: "Sold",
    rejected: "Needs changes",
};
const LISTING_STATUS_COLORS: Record<string, { bar: string; dot: string }> = {
    live: { bar: "bg-primary", dot: "bg-primary" },
    pending: { bar: "bg-chart-5", dot: "bg-chart-5" },
    sold: { bar: "bg-chart-4", dot: "bg-chart-4" },
    rejected: { bar: "bg-destructive", dot: "bg-destructive" },
    other: { bar: "bg-muted-foreground/50", dot: "bg-muted-foreground/50" },
};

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

function orderStatusClass(status: string) {
    if (
        status === "delivered" ||
        status === "confirmed" ||
        status === "shipped"
    ) {
        return "border-primary/25 bg-primary/5 text-primary";
    }
    if (status === "pending") {
        return "border-accent/40 bg-accent/10 text-accent-foreground";
    }
    if (status === "cancelled" || status === "refunded") {
        return "border-destructive/25 bg-destructive/10 text-destructive";
    }
    return "text-muted-foreground";
}

function sumStatuses(
    rows: Array<{ _id: string; count: number }>,
    statuses: string[],
) {
    const wanted = new Set(statuses);
    return rows.reduce(
        (sum, row) =>
            wanted.has(row._id) ? sum + (Number(row.count) || 0) : sum,
        0,
    );
}

function statusLabel(key: string) {
    return (
        LISTING_STATUS_LABELS[key] ||
        key
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, (character) => character.toUpperCase())
    );
}

function buildListingBreakdown(rows: Array<{ _id: string; count: number }>) {
    const counts = new Map<string, number>();

    for (const row of rows) {
        const count = Number(row.count) || 0;
        if (count <= 0) continue;
        const key =
            row._id === "approved" || row._id === "active"
                ? "live"
                : row._id;
        counts.set(key, (counts.get(key) ?? 0) + count);
    }

    const knownKeys = new Set(LISTING_STATUS_ORDER);
    const keys = [
        ...LISTING_STATUS_ORDER.filter((key) => counts.has(key)),
        ...Array.from(counts.keys())
            .filter((key) => !knownKeys.has(key))
            .sort(),
    ];

    return keys.map((key) => ({
        key,
        label: statusLabel(key),
        count: counts.get(key) ?? 0,
        ...(LISTING_STATUS_COLORS[key] ?? LISTING_STATUS_COLORS.other),
    }));
}

function buildActionItems(
    stats: SellerDashboardStats,
    pendingListings: number,
    rejectedListings: number,
): ActionItem[] {
    const items: ActionItem[] = [];

    if (stats.pendingShipments > 0) {
        const count = stats.pendingShipments;
        items.push({
            key: "shipments",
            label: "Ship confirmed orders",
            description: `${count} ${count === 1 ? "order is" : "orders are"} ready to ship`,
            count,
            href: "/dashboard/seller/sales",
            icon: Truck,
            iconClass: "bg-primary/10 text-primary",
        });
    }

    if (rejectedListings > 0) {
        items.push({
            key: "rejected",
            label: "Fix rejected listings",
            description: `${rejectedListings} ${rejectedListings === 1 ? "listing needs" : "listings need"} changes`,
            count: rejectedListings,
            href: "/dashboard/seller/listings",
            icon: AlertTriangle,
            iconClass: "bg-destructive/10 text-destructive",
        });
    }

    if (pendingListings > 0) {
        items.push({
            key: "review",
            label: "Listings in review",
            description: `${pendingListings} ${pendingListings === 1 ? "listing is" : "listings are"} awaiting admin approval`,
            count: pendingListings,
            href: "/dashboard/seller/listings",
            icon: Clock,
            iconClass: "bg-accent/15 text-accent-foreground",
        });
    }

    if (stats.totalListings === 0) {
        items.push({
            key: "first-listing",
            label: "Publish your first listing",
            description: "Add an item so buyers can start shopping.",
            href: "/dashboard/seller/listings/create",
            icon: Plus,
            iconClass: "bg-primary/10 text-primary",
        });
    }

    return items;
}

function SummaryCard({
    label,
    value,
    hint,
    icon: Icon,
    href,
    highlight = false,
}: SummaryCardConfig) {
    return (
        <Link
            href={href}
            className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        >
            <Card
                size="sm"
                className={cn(
                    "h-full rounded-2xl shadow-xs transition-shadow duration-200 group-hover:shadow-md",
                    highlight && "ring-accent/40",
                )}
            >
                <CardContent className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-muted-foreground">
                            {label}
                        </p>
                        <p
                            title={String(value)}
                            className="mt-1 truncate font-display text-xl font-bold tabular-nums sm:text-2xl"
                        >
                            {value}
                        </p>
                        <p
                            className={cn(
                                "mt-0.5 truncate text-[11px]",
                                highlight
                                    ? "font-medium text-foreground"
                                    : "text-muted-foreground",
                            )}
                        >
                            {hint}
                        </p>
                    </div>
                    <span
                        className={cn(
                            "grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-200",
                            highlight
                                ? "bg-accent/20 text-accent-foreground group-hover:bg-accent"
                                : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
                        )}
                    >
                        <Icon aria-hidden="true" className="size-5" />
                    </span>
                </CardContent>
            </Card>
        </Link>
    );
}

function RecentOrdersCard({
    orders,
    totalListings,
}: {
    orders: SellerDashboardStats["recentOrders"];
    totalListings: number;
}) {
    const recentOrders = orders.slice(0, 4);

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Recent orders
                    </CardTitle>
                    <CardDescription>
                        Latest orders from your buyers
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/seller/sales"
                        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        View all
                        <ArrowRight
                            aria-hidden="true"
                            className="size-3.5"
                        />
                    </Link>
                </CardAction>
            </CardHeader>
            <CardContent>
                {recentOrders.length ? (
                    <div className="space-y-1">
                        {recentOrders.map((order) => (
                            <Link
                                key={order._id}
                                href="/dashboard/seller/sales"
                                className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                {order.listingImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={order.listingImage}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-border"
                                    />
                                ) : (
                                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {order.listingTitle ||
                                            "Marketplace order"}
                                    </p>
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                        {order.buyerName || "Buyer"}
                                        <span
                                            aria-hidden="true"
                                            className="mx-1.5"
                                        >
                                            ·
                                        </span>
                                        {formatDate(order.createdAt)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                    <p className="text-sm font-semibold tabular-nums">
                                        {formatBdt(order.amount)}
                                    </p>
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            "h-6 capitalize",
                                            orderStatusClass(order.status),
                                        )}
                                    >
                                        {order.status}
                                    </Badge>
                                    {order.paymentStatus !== "paid" &&
                                        order.status !== "cancelled" &&
                                        order.status !== "refunded" && (
                                            <span className="text-[11px] font-medium text-destructive">
                                                Payment due
                                            </span>
                                        )}
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
                        <ShoppingBag
                            aria-hidden="true"
                            className="size-5 text-muted-foreground"
                        />
                        <p className="mt-2 text-sm font-medium">
                            No orders yet
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                            Orders will appear here after a buyer purchases one
                            of your listings.
                        </p>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            size="sm"
                            render={
                                <Link
                                    href={
                                        totalListings === 0
                                            ? "/dashboard/seller/listings/create"
                                            : "/dashboard/seller/sales"
                                    }
                                />
                            }
                            className="mt-4 h-9 rounded-xl"
                        >
                            {totalListings === 0
                                ? "Create listing"
                                : "View sales"}
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function NeedsAttentionCard({ items }: { items: ActionItem[] }) {
    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Needs attention
                    </CardTitle>
                    <CardDescription>
                        Orders and listings waiting on you
                    </CardDescription>
                </div>
            </CardHeader>
            <CardContent>
                {items.length ? (
                    <div className="space-y-2">
                        {items.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    className="group flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/25 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                >
                                    <span
                                        className={cn(
                                            "grid size-9 shrink-0 place-items-center rounded-xl",
                                            item.iconClass,
                                        )}
                                    >
                                        <Icon
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <p className="truncate text-sm font-semibold">
                                                {item.label}
                                            </p>
                                            {typeof item.count ===
                                                "number" && (
                                                <Badge
                                                    variant="secondary"
                                                    className="h-5 px-1.5 text-[11px] tabular-nums"
                                                >
                                                    {item.count}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                            {item.description}
                                        </p>
                                    </div>
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                                    />
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-3 ring-1 ring-primary/10">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <CheckCircle2
                                aria-hidden="true"
                                className="size-5"
                            />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">
                                You&apos;re all caught up
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                No orders are waiting to ship and no listings
                                need changes.
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function ListingStatusCard({
    statuses,
    totalListings,
    liveListings,
}: {
    statuses: SellerDashboardStats["listingStatuses"];
    totalListings: number;
    liveListings: number;
}) {
    const breakdown = buildListingBreakdown(statuses);
    const segmentsTotal = breakdown.reduce(
        (sum, item) => sum + item.count,
        0,
    );
    const percentBase = totalListings > 0 ? totalListings : segmentsTotal;
    const summaryLabel = breakdown
        .map((item) => `${item.label}: ${item.count}`)
        .join(", ");

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Listing status
                    </CardTitle>
                    <CardDescription>
                        Inventory by moderation state
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/seller/listings"
                        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        Manage
                        <ArrowRight
                            aria-hidden="true"
                            className="size-3.5"
                        />
                    </Link>
                </CardAction>
            </CardHeader>
            <CardContent>
                {totalListings === 0 || breakdown.length === 0 ? (
                    <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
                        <PackageOpen
                            aria-hidden="true"
                            className="size-5 text-muted-foreground"
                        />
                        <p className="mt-2 text-sm font-medium">
                            No listings yet
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                            Create your first listing for admin review.
                        </p>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            size="sm"
                            render={
                                <Link href="/dashboard/seller/listings/create" />
                            }
                            className="mt-4 h-9 rounded-xl"
                        >
                            <Plus aria-hidden="true" className="size-3.5" />
                            Create listing
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div
                            role="img"
                            aria-label={`Listing status breakdown: ${summaryLabel}`}
                            className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                        >
                            {breakdown.map((item) => (
                                <span
                                    key={item.key}
                                    aria-hidden="true"
                                    className={cn("h-full", item.bar)}
                                    style={{
                                        width: `${(item.count / segmentsTotal) * 100}%`,
                                    }}
                                />
                            ))}
                        </div>
                        <ul className="grid gap-2 sm:grid-cols-2">
                            {breakdown.map((item) => (
                                <li
                                    key={item.key}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2"
                                >
                                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium">
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "size-2 shrink-0 rounded-full",
                                                item.dot,
                                            )}
                                        />
                                        <span className="truncate">
                                            {item.label}
                                        </span>
                                    </span>
                                    <span className="shrink-0 text-xs font-semibold tabular-nums">
                                        {item.count}
                                        <span className="font-normal text-muted-foreground">
                                            {" "}
                                            ·{" "}
                                            {Math.round(
                                                (item.count / percentBase) * 100,
                                            )}
                                            %
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-xs leading-5 text-muted-foreground">
                            {liveListings > 0
                                ? `${liveListings} live ${liveListings === 1 ? "listing is" : "listings are"} visible in the marketplace and on your storefront.`
                                : "No live listings yet. Approved listings appear in the marketplace and on your storefront."}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function StorefrontCard({
    profile,
    isLoading,
    storeName,
}: {
    profile?: MyProfile;
    isLoading: boolean;
    storeName: string;
}) {
    if (isLoading) {
        return (
            <Card className="h-full rounded-2xl shadow-xs">
                <CardHeader>
                    <div className="flex items-start gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <Store aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <CardTitle className="font-display text-lg">
                                Storefront
                            </CardTitle>
                            <CardDescription>
                                What buyers see on your public shop page
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <span className="sr-only">
                        Loading your storefront...
                    </span>
                    <div aria-hidden="true" className="space-y-4">
                        <Skeleton className="h-28 w-full rounded-xl" />
                        <Skeleton className="h-9 w-full rounded-xl" />
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-3 w-16" />
                            </div>
                            <Skeleton className="h-1.5 w-full rounded-full" />
                            <div className="flex flex-wrap gap-1.5">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <Skeleton
                                        key={index}
                                        className="h-5 w-16 rounded-full"
                                    />
                                ))}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Skeleton className="h-9 w-24 rounded-xl" />
                            <Skeleton className="h-9 w-36 rounded-xl" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const shopSlug = profile?.shopSlug || "";
    const tagline =
        profile?.shopTagline?.trim() ||
        profile?.businessDescription?.trim() ||
        "Add a short tagline so buyers know what your store offers.";
    const steps = [
        { label: "Logo", done: Boolean(profile?.image) },
        { label: "Banner", done: Boolean(profile?.shopBanner) },
        { label: "Tagline", done: Boolean(profile?.shopTagline?.trim()) },
        { label: "Public area", done: Boolean(profile?.shopLocation?.trim()) },
    ];
    const completed = steps.filter((step) => step.done).length;
    const progress = Math.round((completed / steps.length) * 100);

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Store aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <CardTitle className="font-display text-lg">
                            Storefront
                        </CardTitle>
                        <CardDescription>
                            What buyers see on your public shop page
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
                    <ShopBannerVisual
                        banner={profile?.shopBanner}
                        storeName={storeName}
                        className="h-16"
                    />
                    <div className="px-3 pb-3">
                        <Avatar className="-mt-4 size-9 rounded-xl shadow-xs ring-2 ring-card">
                            {profile?.image && (
                                <AvatarImage src={profile.image} alt="" />
                            )}
                            <AvatarFallback className="rounded-xl text-xs font-semibold">
                                {getInitials(storeName, "S")}
                            </AvatarFallback>
                        </Avatar>
                        <p className="mt-1.5 truncate text-sm font-semibold">
                            {storeName}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {tagline}
                        </p>
                    </div>
                </div>

                {shopSlug ? (
                    <Link
                        href={`/shops/${shopSlug}`}
                        target="_blank"
                        className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2 transition-colors hover:border-primary/25 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        <Link2
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-muted-foreground"
                        />
                        <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                            /shops/{shopSlug}
                        </span>
                        <ExternalLink
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-muted-foreground"
                        />
                    </Link>
                ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                        <Link2
                            aria-hidden="true"
                            className="size-3.5 shrink-0"
                        />
                        Store link is generated when you save your profile.
                    </div>
                )}

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            Store readiness
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-foreground">
                            {completed}/{steps.length} complete
                        </p>
                    </div>
                    <div
                        role="progressbar"
                        aria-label="Storefront setup"
                        aria-valuemin={0}
                        aria-valuemax={steps.length}
                        aria-valuenow={completed}
                        aria-valuetext={`${completed} of ${steps.length} complete`}
                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                    >
                        <div
                            className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <ul className="flex flex-wrap gap-1.5">
                        {steps.map((step) => (
                            <li
                                key={step.label}
                                className={cn(
                                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                    step.done
                                        ? "border-primary/20 bg-primary/5 text-primary"
                                        : "border-border bg-background text-muted-foreground",
                                )}
                            >
                                {step.done ? (
                                    <CheckCircle2
                                        aria-hidden="true"
                                        className="size-3"
                                    />
                                ) : (
                                    <Circle
                                        aria-hidden="true"
                                        className="size-3"
                                    />
                                )}
                                {step.label}
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs leading-5 text-muted-foreground">
                        {completed === steps.length
                            ? "Your storefront is complete and ready to share."
                            : "Finish these details so buyers can recognize and trust your shop."}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {shopSlug && (
                        <Button
                            nativeButton={false}
                            variant="accent"
                            size="sm"
                            className="h-9 rounded-xl"
                            render={
                                <Link
                                    href={`/shops/${shopSlug}`}
                                    target="_blank"
                                />
                            }
                        >
                            <ExternalLink
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Visit shop
                        </Button>
                    )}
                    <Button
                        nativeButton={false}
                        variant={shopSlug ? "outline" : "default"}
                        size="sm"
                        className="h-9 rounded-xl"
                        render={<Link href="/dashboard/seller/profile" />}
                    >
                        <Store aria-hidden="true" className="size-3.5" />
                        Edit store profile
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function SellerDashboardSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your seller dashboard...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Card
                            key={index}
                            size="sm"
                            className="rounded-2xl shadow-xs"
                        >
                            <CardContent className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1 space-y-2">
                                    <Skeleton className="h-3 w-20" />
                                    <Skeleton className="h-6 w-16" />
                                    <Skeleton className="h-3 w-14" />
                                </div>
                                <Skeleton className="size-10 shrink-0 rounded-xl" />
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    <Card className="rounded-2xl shadow-xs">
                        <CardHeader>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-32" />
                                <Skeleton className="h-3 w-48" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {Array.from({ length: 4 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3"
                                >
                                    <Skeleton className="size-11 shrink-0 rounded-lg" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-2/3" />
                                        <Skeleton className="h-3 w-32" />
                                    </div>
                                    <Skeleton className="h-6 w-20 rounded-full" />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl shadow-xs">
                        <CardHeader>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-36" />
                                <Skeleton className="h-3 w-44" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {Array.from({ length: 2 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3 rounded-xl border border-border/70 p-3"
                                >
                                    <Skeleton className="size-9 shrink-0 rounded-xl" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-28" />
                                        <Skeleton className="h-3 w-40" />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    <Card className="rounded-2xl shadow-xs">
                        <CardHeader>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-32" />
                                <Skeleton className="h-3 w-44" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Skeleton className="h-2.5 w-full rounded-full" />
                            <div className="grid gap-2 sm:grid-cols-2">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <Skeleton
                                        key={index}
                                        className="h-10 w-full rounded-xl"
                                    />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl shadow-xs">
                        <CardHeader>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-28" />
                                <Skeleton className="h-3 w-44" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <Skeleton className="h-28 w-full rounded-xl" />
                            <Skeleton className="h-9 w-full rounded-xl" />
                        </CardContent>
                    </Card>
                </section>
            </div>
        </div>
    );
}

function formatTrendMonth(value: string) {
    const [year, month] = value.split("-").map(Number);
    if (!year || !month) return value;
    return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
    });
}

function SalesTrendCard({
    trends,
}: {
    trends: SellerDashboardStats["monthlyTrends"];
}) {
    const rows = (trends ?? []).slice(-6);
    const maxOrders = Math.max(
        1,
        ...rows.map((row) => Number(row.orders) || 0),
    );
    const windowOrders = rows.reduce(
        (sum, row) => sum + (Number(row.orders) || 0),
        0,
    );
    const windowRevenue = rows.reduce(
        (sum, row) => sum + (Number(row.revenue) || 0),
        0,
    );

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Sales trend
                    </CardTitle>
                    <CardDescription>
                        Monthly order volume and paid revenue
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/seller/sales"
                        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        View sales
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                </CardAction>
            </CardHeader>
            <CardContent>
                {rows.length ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                            <div className="rounded-xl border border-border/70 bg-background/70 p-3">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    Orders in view
                                </p>
                                <p className="mt-1 truncate font-display text-base font-bold tabular-nums sm:text-lg">
                                    {windowOrders.toLocaleString("en-BD")}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border/70 bg-background/70 p-3">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    Paid revenue
                                </p>
                                <p
                                    title={formatBdt(windowRevenue)}
                                    className="mt-1 truncate font-display text-base font-bold tabular-nums sm:text-lg"
                                >
                                    {formatBdt(windowRevenue)}
                                </p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {rows.map((row, index) => {
                                const orders = Number(row.orders) || 0;
                                const revenue = Number(row.revenue) || 0;
                                const width =
                                    orders > 0
                                        ? Math.max(
                                              (orders / maxOrders) * 100,
                                              2,
                                          )
                                        : 0;
                                const isLatest = index === rows.length - 1;
                                return (
                                    <div
                                        key={row._id}
                                        className="flex items-center gap-3"
                                    >
                                        <span
                                            title={formatTrendMonth(row._id)}
                                            className="w-18 shrink-0 truncate text-xs text-muted-foreground sm:w-20"
                                        >
                                            {formatTrendMonth(row._id)}
                                        </span>
                                        <div
                                            role="img"
                                            aria-label={`${formatTrendMonth(row._id)}: ${orders} orders and ${formatBdt(revenue)} in paid revenue`}
                                            className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
                                        >
                                            <div
                                                className={cn(
                                                    "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
                                                    isLatest
                                                        ? "bg-accent"
                                                        : "bg-primary/80",
                                                )}
                                                style={{ width: `${width}%` }}
                                            />
                                        </div>
                                        <div className="w-24 shrink-0 text-right sm:w-28">
                                            <p className="truncate text-xs font-semibold tabular-nums">
                                                {orders.toLocaleString("en-BD")}{" "}
                                                orders
                                            </p>
                                            <p
                                                title={formatBdt(revenue)}
                                                className="truncate text-[11px] tabular-nums text-muted-foreground"
                                            >
                                                {formatBdt(revenue)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-xs leading-5 text-muted-foreground">
                            Revenue counts paid orders only.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                        <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                            <BarChart3 aria-hidden="true" className="size-5" />
                        </span>
                        <p className="mt-3 text-sm font-semibold">
                            No sales activity yet
                        </p>
                        <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                            Orders and paid revenue will appear here after buyers
                            complete checkout.
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export default function SellerDashboardPage() {
    const { user } = useAuth();
    const statsQuery = useQuery({
        queryKey: ["dashboard", "seller", "stats"],
        queryFn: () =>
            bffGet<{ stats: SellerDashboardStats }>("/orders/sales/stats"),
    });
    const profileQuery = useMyProfile();

    const stats = statsQuery.data?.stats;
    const profile = profileQuery.data?.user;
    const storeName =
        profile?.businessName || user?.businessName || user?.name || "Seller";
    const isRefreshing = statsQuery.isFetching || profileQuery.isFetching;

    const statusRows = stats?.listingStatuses ?? [];
    const liveListings = sumStatuses(statusRows, ["approved", "active"]);
    const pendingListings = sumStatuses(statusRows, ["pending"]);
    const rejectedListings = sumStatuses(statusRows, ["rejected"]);

    const summaryCards: SummaryCardConfig[] = stats
        ? [
              {
                  label: "Total listings",
                  value: stats.totalListings,
                  hint:
                      stats.totalListings === 0
                          ? "No listings yet"
                          : pendingListings > 0
                            ? `${liveListings} live · ${pendingListings} in review`
                            : `${liveListings} live`,
                  icon: Package,
                  href: "/dashboard/seller/listings",
              },
              {
                  label: "Orders received",
                  value: stats.totalOrders,
                  hint:
                      stats.totalOrders === 0 ? "No orders yet" : "All time",
                  icon: ShoppingBag,
                  href: "/dashboard/seller/sales",
              },
              {
                  label: "Sales revenue",
                  value: formatBdt(stats.totalRevenue),
                  hint: "Paid orders",
                  icon: DollarSign,
                  href: "/dashboard/seller/sales",
              },
              {
                  label: "Pending shipments",
                  value: stats.pendingShipments,
                  hint:
                      stats.pendingShipments > 0
                          ? "Needs action"
                          : "All caught up",
                  icon: Truck,
                  href: "/dashboard/seller/sales",
                  highlight: stats.pendingShipments > 0,
              },
          ]
        : [];

    const actionItems = stats
        ? buildActionItems(stats, pendingListings, rejectedListings)
        : [];

    function refreshAll() {
        void statsQuery.refetch();
        void profileQuery.refetch();
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller workspace"
                    title={storeName}
                    description="Track sales, orders, and listings from one place."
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

                {statsQuery.isLoading ? (
                    <SellerDashboardSkeleton />
                ) : statsQuery.isError || !stats ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load your seller dashboard
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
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
                                Try again
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <section
                            aria-label="Seller summary"
                            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                        >
                            {summaryCards.map((card, index) => (
                                <motion.div
                                    key={card.label}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: 0.3,
                                        delay: index * 0.04,
                                        ease: EASE_OUT,
                                    }}
                                    className="min-w-0"
                                >
                                    <SummaryCard {...card} />
                                </motion.div>
                            ))}
                        </section>

                        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.1,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <RecentOrdersCard
                                    orders={stats.recentOrders ?? []}
                                    totalListings={stats.totalListings}
                                />
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.14,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <NeedsAttentionCard items={actionItems} />
                            </motion.div>
                        </section>

                        <section className="min-w-0">
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.16,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <SalesTrendCard
                                    trends={stats.monthlyTrends ?? []}
                                />
                            </motion.div>
                        </section>

                        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.18,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <ListingStatusCard
                                    statuses={statusRows}
                                    totalListings={stats.totalListings}
                                    liveListings={liveListings}
                                />
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.22,
                                    ease: EASE_OUT,
                                }}
                                className="min-w-0"
                            >
                                <StorefrontCard
                                    profile={profile}
                                    isLoading={profileQuery.isLoading}
                                    storeName={storeName}
                                />
                            </motion.div>
                        </section>
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
