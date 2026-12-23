"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    CheckCircle2,
    DollarSign,
    Package,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Store,
    Tag,
    TrendingUp,
    Truck,
    Users,
    type LucideIcon,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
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
import { formatBdt } from "@/lib/profile";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface CountRow {
    _id: string;
    count: number;
}

interface TrendPoint {
    _id: string;
    orders: number;
    revenue: number;
}

interface ListingTrendPoint {
    _id: string;
    listings: number;
}

interface CategoryPoint {
    _id: string | null;
    listings: number;
}

interface ApplicationTrendPoint {
    _id: string;
    approved: number;
    rejected: number;
}

interface StatsResponse {
    stats: {
        users: CountRow[];
        totalSellers: number;
        listings: CountRow[];
        orders: CountRow[];
        reviews: number;
        applications: CountRow[];
        totalRevenue: number;
        trends: TrendPoint[];
        listingTrends: ListingTrendPoint[];
        popularCategories: CategoryPoint[];
        applicationTrends: ApplicationTrendPoint[];
    };
}

interface SummaryCardConfig {
    label: string;
    value: string | number;
    hint: string;
    icon: LucideIcon;
    href: string;
    highlight?: boolean;
}

interface QueueItem {
    key: string;
    label: string;
    description: string;
    count: number;
    href: string;
    icon: LucideIcon;
    iconClass: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LISTING_STATUS_ORDER = ["live", "pending", "sold", "rejected"];
const LISTING_STATUS_LABELS: Record<string, string> = {
    live: "Live",
    pending: "In review",
    sold: "Sold",
    rejected: "Rejected",
};
const LISTING_STATUS_COLORS: Record<string, { bar: string; dot: string }> = {
    live: { bar: "bg-primary", dot: "bg-primary" },
    pending: { bar: "bg-chart-5", dot: "bg-chart-5" },
    sold: { bar: "bg-chart-4", dot: "bg-chart-4" },
    rejected: { bar: "bg-destructive", dot: "bg-destructive" },
    other: { bar: "bg-muted-foreground/50", dot: "bg-muted-foreground/50" },
};

function countRows(rows: CountRow[], key: string) {
    return rows.find((row) => row._id === key)?.count || 0;
}

function sumCounts(rows: CountRow[]) {
    return rows.reduce((sum, row) => sum + (Number(row.count) || 0), 0);
}

function formatCount(value: number) {
    const safeValue = Number.isFinite(value) ? value : 0;
    return safeValue.toLocaleString("en-BD");
}

function monthDate(value: string) {
    const [year, month] = value.split("-").map(Number);
    if (!year || !month) return null;
    return new Date(year, month - 1, 1);
}

function formatMonth(value: string) {
    const date = monthDate(value);
    if (!date) return value;
    return date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
    });
}

function formatMonthShort(value: string) {
    const date = monthDate(value);
    if (!date) return value;
    return date.toLocaleDateString("en-US", { month: "short" });
}

function statusLabel(key: string) {
    return (
        LISTING_STATUS_LABELS[key] ||
        key
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, (character) => character.toUpperCase())
    );
}

function buildListingBreakdown(rows: CountRow[]) {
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

function buildQueueItems(
    pendingApplications: number,
    pendingListings: number,
    awaitingShipment: number,
): QueueItem[] {
    const items: QueueItem[] = [];

    if (pendingApplications > 0) {
        items.push({
            key: "applications",
            label: "Seller applications",
            description: "Review new applicants and make a decision.",
            count: pendingApplications,
            href: "/dashboard/admin/sellers",
            icon: ShieldCheck,
            iconClass: "bg-accent/15 text-accent-foreground",
        });
    }

    if (pendingListings > 0) {
        items.push({
            key: "listings",
            label: "Listings in review",
            description: "Approve or reject listings submitted by sellers.",
            count: pendingListings,
            href: "/dashboard/admin/listings",
            icon: Package,
            iconClass: "bg-primary/10 text-primary",
        });
    }

    if (awaitingShipment > 0) {
        items.push({
            key: "orders",
            label: "Orders ready to ship",
            description: "Confirmed orders waiting on fulfillment.",
            count: awaitingShipment,
            href: "/dashboard/admin/orders",
            icon: Truck,
            iconClass: "bg-chart-5/15 text-foreground",
        });
    }

    return items;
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

function EmptyState({
    icon: Icon,
    title,
    description,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
}) {
    return (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
            <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">{title}</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                {description}
            </p>
        </div>
    );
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
                <CardContent className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-muted-foreground">
                            {label}
                        </p>
                        <p
                            title={String(value)}
                            className="mt-1 truncate font-display text-lg font-bold tabular-nums sm:text-xl xl:text-2xl"
                        >
                            {value}
                        </p>
                        <p
                            title={hint}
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

function NeedsAttentionCard({ items }: { items: QueueItem[] }) {
    return (
        <Card className="rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Needs attention
                    </CardTitle>
                    <CardDescription>
                        Queues waiting on an admin decision or action
                    </CardDescription>
                </div>
            </CardHeader>
            <CardContent>
                {items.length ? (
                    <div className="grid gap-2.5 md:grid-cols-3">
                        {items.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    className="group flex items-center gap-3 rounded-xl border border-border/70 p-3.5 transition-colors hover:border-primary/25 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                >
                                    <span
                                        className={cn(
                                            "grid size-10 shrink-0 place-items-center rounded-xl",
                                            item.iconClass,
                                        )}
                                    >
                                        <Icon
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">
                                            {item.label}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                            {item.description}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <span className="grid h-7 min-w-7 place-items-center rounded-lg bg-muted px-2 text-xs font-semibold tabular-nums text-foreground">
                                            {formatCount(item.count)}
                                        </span>
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                                        />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-3.5 ring-1 ring-primary/10">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <CheckCircle2
                                aria-hidden="true"
                                className="size-5"
                            />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">
                                All caught up
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                No seller applications, listings, or confirmed
                                orders are waiting for action.
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function OrdersRevenueCard({ trends }: { trends: TrendPoint[] }) {
    const rows = trends.slice(-6);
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
    const latest = rows[rows.length - 1];

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Orders &amp; revenue
                    </CardTitle>
                    <CardDescription>
                        Monthly order volume and paid revenue
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/admin/orders"
                        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        View orders
                        <ArrowRight
                            aria-hidden="true"
                            className="size-3.5"
                        />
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
                                    {formatCount(windowOrders)}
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
                                            title={formatMonth(row._id)}
                                            className="w-[4.5rem] shrink-0 truncate text-xs text-muted-foreground sm:w-20"
                                        >
                                            {formatMonth(row._id)}
                                        </span>
                                        <div
                                            role="img"
                                            aria-label={`${formatMonth(row._id)}: ${formatCount(orders)} orders and ${formatBdt(revenue)} in paid revenue`}
                                            className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
                                        >
                                            <div
                                                className={cn(
                                                    "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
                                                    isLatest
                                                        ? "bg-accent"
                                                        : "bg-primary/80",
                                                )}
                                                style={{
                                                    width: `${width}%`,
                                                }}
                                            />
                                        </div>
                                        <div className="w-24 shrink-0 text-right sm:w-28">
                                            <p className="truncate text-xs font-semibold tabular-nums">
                                                {formatCount(orders)} orders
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
                            {latest
                                ? ` Latest month: ${formatBdt(Number(latest.revenue) || 0)}.`
                                : ""}
                        </p>
                    </div>
                ) : (
                    <EmptyState
                        icon={BarChart3}
                        title="No order activity yet"
                        description="Orders and paid revenue will appear here after buyers start checking out."
                    />
                )}
            </CardContent>
        </Card>
    );
}

function ListingStatusCard({
    rows,
    totalListings,
    liveListings,
}: {
    rows: CountRow[];
    totalListings: number;
    liveListings: number;
}) {
    const breakdown = buildListingBreakdown(rows);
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
                        Inventory across moderation states
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/admin/listings"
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
                    <EmptyState
                        icon={Package}
                        title="No listings yet"
                        description="Seller listings will appear here once they are submitted for review."
                    />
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
                                        {formatCount(item.count)}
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
                                ? `${formatCount(liveListings)} live ${liveListings === 1 ? "listing is" : "listings are"} visible in the marketplace.`
                                : "No live listings yet. Approved listings appear in the marketplace."}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function ListingGrowthCard({ trends }: { trends: ListingTrendPoint[] }) {
    const rows = trends.slice(-6);
    const maxListings = Math.max(
        1,
        ...rows.map((row) => Number(row.listings) || 0),
    );
    const windowListings = rows.reduce(
        (sum, row) => sum + (Number(row.listings) || 0),
        0,
    );

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        New listings
                    </CardTitle>
                    <CardDescription>Listings created each month</CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/admin/listings"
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
                {rows.length ? (
                    <div className="space-y-3">
                        <div
                            role="img"
                            aria-label={`New listings by month: ${rows.map((row) => `${formatMonth(row._id)}: ${formatCount(Number(row.listings) || 0)}`).join(", ")}`}
                            className="flex h-36 items-end gap-2 sm:gap-3"
                        >
                            {rows.map((row, index) => {
                                const count = Number(row.listings) || 0;
                                const height =
                                    count > 0
                                        ? Math.max(
                                              (count / maxListings) * 96,
                                              6,
                                          )
                                        : 0;
                                const isLatest = index === rows.length - 1;

                                return (
                                    <div
                                        key={row._id}
                                        title={`${formatMonth(row._id)}: ${formatCount(count)} ${count === 1 ? "listing" : "listings"}`}
                                        className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                                    >
                                        <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                                            {formatCount(count)}
                                        </span>
                                        <div className="flex h-24 w-full items-end justify-center">
                                            <div
                                                className={cn(
                                                    "w-full max-w-9 rounded-t-lg transition-[height] duration-300 motion-reduce:transition-none",
                                                    isLatest
                                                        ? "bg-accent"
                                                        : "bg-primary/80",
                                                )}
                                                style={{
                                                    height: `${height}px`,
                                                }}
                                            />
                                        </div>
                                        <span className="w-full truncate text-center text-[11px] text-muted-foreground">
                                            {formatMonthShort(row._id)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-xs leading-5 text-muted-foreground">
                            {formatCount(windowListings)} new{" "}
                            {windowListings === 1 ? "listing" : "listings"} in
                            the last {rows.length}{" "}
                            {rows.length === 1 ? "month" : "months"}.
                        </p>
                    </div>
                ) : (
                    <EmptyState
                        icon={TrendingUp}
                        title="No listing activity yet"
                        description="New listings will be charted here as sellers publish inventory."
                    />
                )}
            </CardContent>
        </Card>
    );
}

function SellerApplicationsCard({
    trends,
}: {
    trends: ApplicationTrendPoint[];
}) {
    const rows = trends.slice(-6);
    const maxTotal = Math.max(
        1,
        ...rows.map(
            (row) =>
                (Number(row.approved) || 0) + (Number(row.rejected) || 0),
        ),
    );
    const windowApproved = rows.reduce(
        (sum, row) => sum + (Number(row.approved) || 0),
        0,
    );
    const windowRejected = rows.reduce(
        (sum, row) => sum + (Number(row.rejected) || 0),
        0,
    );

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Seller applications
                    </CardTitle>
                    <CardDescription>
                        Approval decisions by month
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/admin/sellers"
                        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        Review
                        <ArrowRight
                            aria-hidden="true"
                            className="size-3.5"
                        />
                    </Link>
                </CardAction>
            </CardHeader>
            <CardContent>
                {rows.length ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                    <span
                                        aria-hidden="true"
                                        className="size-2 rounded-full bg-primary"
                                    />
                                    Approved
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span
                                        aria-hidden="true"
                                        className="size-2 rounded-full bg-destructive"
                                    />
                                    Rejected
                                </span>
                            </div>
                            <p className="text-xs tabular-nums text-muted-foreground">
                                {formatCount(windowApproved)} approved ·{" "}
                                {formatCount(windowRejected)} rejected
                            </p>
                        </div>

                        <div className="space-y-3">
                            {rows.map((row) => {
                                const approved = Number(row.approved) || 0;
                                const rejected = Number(row.rejected) || 0;
                                const total = approved + rejected;
                                const width =
                                    total > 0
                                        ? (total / maxTotal) * 100
                                        : 0;
                                const approvedPct =
                                    total > 0 ? (approved / total) * 100 : 0;
                                const rejectedPct =
                                    total > 0 ? 100 - approvedPct : 0;

                                return (
                                    <div
                                        key={row._id}
                                        className="flex items-center gap-3"
                                    >
                                        <span
                                            title={formatMonth(row._id)}
                                            className="w-[4.5rem] shrink-0 truncate text-xs text-muted-foreground sm:w-20"
                                        >
                                            {formatMonth(row._id)}
                                        </span>
                                        <div
                                            role="img"
                                            aria-label={`${formatMonth(row._id)}: ${formatCount(approved)} approved and ${formatCount(rejected)} rejected applications`}
                                            className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
                                        >
                                            {total > 0 && (
                                                <div
                                                    className="flex h-full overflow-hidden rounded-full"
                                                    style={{
                                                        width: `${width}%`,
                                                    }}
                                                >
                                                    {approved > 0 && (
                                                        <span
                                                            className="h-full bg-primary"
                                                            style={{
                                                                width: `${approvedPct}%`,
                                                            }}
                                                        />
                                                    )}
                                                    {rejected > 0 && (
                                                        <span
                                                            className="h-full bg-destructive/80"
                                                            style={{
                                                                width: `${rejectedPct}%`,
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <span
                                            title={`${formatCount(approved)} approved, ${formatCount(rejected)} rejected`}
                                            className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums"
                                        >
                                            {formatCount(approved)} /{" "}
                                            {formatCount(rejected)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        <p className="text-xs leading-5 text-muted-foreground">
                            Approved / rejected decisions recorded per month.
                        </p>
                    </div>
                ) : (
                    <EmptyState
                        icon={ShieldCheck}
                        title="No reviewed applications yet"
                        description="Approval and rejection decisions will appear here once applications are reviewed."
                    />
                )}
            </CardContent>
        </Card>
    );
}

function PopularCategoriesCard({ categories }: { categories: CategoryPoint[] }) {
    const maxListings = Math.max(
        1,
        ...categories.map((category) => Number(category.listings) || 0),
    );

    return (
        <Card className="h-full rounded-2xl shadow-xs">
            <CardHeader>
                <div>
                    <CardTitle className="font-display text-lg">
                        Popular categories
                    </CardTitle>
                    <CardDescription>
                        Top categories by listing count
                    </CardDescription>
                </div>
                <CardAction>
                    <Link
                        href="/dashboard/admin/categories"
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
                {categories.length ? (
                    <div className="space-y-3.5">
                        {categories.map((category, index) => {
                            const name = category._id ?? "Uncategorized";
                            const count = Number(category.listings) || 0;
                            const width =
                                count > 0
                                    ? Math.max((count / maxListings) * 100, 2)
                                    : 0;

                            return (
                                <div
                                    key={category._id ?? "uncategorized"}
                                    className="space-y-1.5"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span className="grid size-5 shrink-0 place-items-center rounded-md bg-muted text-[10px] font-semibold tabular-nums text-muted-foreground">
                                                {index + 1}
                                            </span>
                                            <span className="truncate text-sm font-medium">
                                                {name}
                                            </span>
                                        </div>
                                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                            {formatCount(count)}
                                        </span>
                                    </div>
                                    <div
                                        role="img"
                                        aria-label={`${name}: ${formatCount(count)} listings`}
                                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                                    >
                                        <div
                                            className="h-full rounded-full bg-primary/80 transition-[width] duration-300 motion-reduce:transition-none"
                                            style={{ width: `${width}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState
                        icon={Tag}
                        title="No category data yet"
                        description="Listing activity will populate category rankings here."
                    />
                )}
            </CardContent>
        </Card>
    );
}

function AdminDashboardSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading platform overview...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <Card
                            key={index}
                            size="sm"
                            className={cn(
                                "rounded-2xl shadow-xs",
                                index === 4 && "col-span-2 sm:col-span-1",
                            )}
                        >
                            <CardContent className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1 space-y-2">
                                    <Skeleton className="h-3 w-20" />
                                    <Skeleton className="h-6 w-16" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                                <Skeleton className="size-10 shrink-0 rounded-xl" />
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardHeader>
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-36" />
                            <Skeleton className="h-3 w-56" />
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-2.5 md:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <div
                                key={index}
                                className="flex items-center gap-3 rounded-xl border border-border/70 p-3.5"
                            >
                                <Skeleton className="size-10 shrink-0 rounded-xl" />
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-28" />
                                    <Skeleton className="h-3 w-40" />
                                </div>
                                <Skeleton className="h-7 w-7 rounded-lg" />
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    <Card className="rounded-2xl shadow-xs">
                        <CardHeader>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-36" />
                                <Skeleton className="h-3 w-52" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <Skeleton className="h-16 w-full rounded-xl" />
                                <Skeleton className="h-16 w-full rounded-xl" />
                            </div>
                            {Array.from({ length: 4 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3"
                                >
                                    <Skeleton className="h-3 w-14" />
                                    <Skeleton className="h-2.5 flex-1 rounded-full" />
                                    <Skeleton className="h-7 w-20" />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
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
                </section>

                <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Card
                            key={index}
                            className={cn(
                                "rounded-2xl shadow-xs",
                                index === 2 && "lg:col-span-2 xl:col-span-1",
                            )}
                        >
                            <CardHeader>
                                <div className="space-y-2">
                                    <Skeleton className="h-5 w-32" />
                                    <Skeleton className="h-3 w-44" />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Skeleton className="h-28 w-full rounded-xl" />
                                <Skeleton className="h-3 w-40" />
                            </CardContent>
                        </Card>
                    ))}
                </section>
            </div>
        </div>
    );
}

export default function AdminDashboardPage() {
    const statsQuery = useQuery({
        queryKey: ["admin", "stats"],
        queryFn: () => bffGet<StatsResponse>("/admin/stats"),
    });

    const stats = statsQuery.data?.stats;
    const isRefreshing = statsQuery.isFetching;

    const userRows = stats?.users ?? [];
    const listingRows = stats?.listings ?? [];
    const orderRows = stats?.orders ?? [];
    const applicationRows = stats?.applications ?? [];

    const buyers = countRows(userRows, "user");
    const sellersByRole = countRows(userRows, "seller");
    const totalUsers = sumCounts(userRows);
    const totalListings = sumCounts(listingRows);
    const totalOrders = sumCounts(orderRows);
    const liveListings =
        countRows(listingRows, "approved") + countRows(listingRows, "active");
    const pendingListings = countRows(listingRows, "pending");
    const pendingApplications = countRows(applicationRows, "pending");
    const awaitingShipment = countRows(orderRows, "confirmed");
    const latestTrend =
        stats?.trends.length ? stats.trends[stats.trends.length - 1] : undefined;

    const summaryCards: SummaryCardConfig[] = stats
        ? [
              {
                  label: "Paid revenue",
                  value: formatBdt(stats.totalRevenue),
                  hint: latestTrend
                      ? `${formatMonth(latestTrend._id)}: ${formatBdt(latestTrend.revenue)}`
                      : "From paid orders",
                  icon: DollarSign,
                  href: "/dashboard/admin/transactions",
              },
              {
                  label: "Orders",
                  value: formatCount(totalOrders),
                  hint: latestTrend
                      ? `${formatCount(latestTrend.orders)} in ${formatMonth(latestTrend._id)}`
                      : "All time",
                  icon: ShoppingBag,
                  href: "/dashboard/admin/orders",
              },
              {
                  label: "Listings",
                  value: formatCount(totalListings),
                  hint:
                      totalListings === 0
                          ? "No listings yet"
                          : `${formatCount(liveListings)} live · ${formatCount(pendingListings)} in review`,
                  icon: Package,
                  href: "/dashboard/admin/listings",
              },
              {
                  label: "Sellers",
                  value: formatCount(stats.totalSellers),
                  hint:
                      pendingApplications > 0
                          ? `${formatCount(pendingApplications)} awaiting review`
                          : "No pending applications",
                  icon: Store,
                  href: "/dashboard/admin/sellers",
                  highlight: pendingApplications > 0,
              },
              {
                  label: "Users",
                  value: formatCount(totalUsers),
                  hint:
                      totalUsers === 0
                          ? "No users yet"
                          : `${formatCount(buyers)} buyers · ${formatCount(sellersByRole)} sellers`,
                  icon: Users,
                  href: "/dashboard/admin/users",
              },
          ]
        : [];

    const queueItems = stats
        ? buildQueueItems(
              pendingApplications,
              pendingListings,
              awaitingShipment,
          )
        : [];

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin workspace"
                    title="Platform overview"
                    description="Monitor marketplace activity, revenue, and moderation queues at a glance."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={isRefreshing}
                        onClick={() => void statsQuery.refetch()}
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
                        render={<Link href="/dashboard/admin/sellers" />}
                    >
                        <ShieldCheck aria-hidden="true" />
                        Review sellers
                    </Button>
                </DashboardPageHeader>

                {statsQuery.isLoading ? (
                    <AdminDashboardSkeleton />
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
                                Could not load platform overview
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={isRefreshing}
                                onClick={() => void statsQuery.refetch()}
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
                            aria-label="Platform summary"
                            className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
                        >
                            {summaryCards.map((card, index) => (
                                <Reveal
                                    key={card.label}
                                    delay={index * 0.04}
                                    className={cn(
                                        "min-w-0",
                                        index === summaryCards.length - 1 &&
                                            "col-span-2 sm:col-span-1",
                                    )}
                                >
                                    <SummaryCard {...card} />
                                </Reveal>
                            ))}
                        </section>

                        <Reveal delay={0.2} className="min-w-0">
                            <NeedsAttentionCard items={queueItems} />
                        </Reveal>

                        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                            <Reveal delay={0.24} className="min-w-0">
                                <OrdersRevenueCard trends={stats.trends} />
                            </Reveal>
                            <Reveal delay={0.28} className="min-w-0">
                                <ListingStatusCard
                                    rows={listingRows}
                                    totalListings={totalListings}
                                    liveListings={liveListings}
                                />
                            </Reveal>
                        </section>

                        <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                            <Reveal delay={0.32} className="min-w-0">
                                <ListingGrowthCard
                                    trends={stats.listingTrends}
                                />
                            </Reveal>
                            <Reveal delay={0.36} className="min-w-0">
                                <SellerApplicationsCard
                                    trends={stats.applicationTrends}
                                />
                            </Reveal>
                            <Reveal
                                delay={0.4}
                                className="min-w-0 lg:col-span-2 xl:col-span-1"
                            >
                                <PopularCategoriesCard
                                    categories={stats.popularCategories}
                                />
                            </Reveal>
                        </section>
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
