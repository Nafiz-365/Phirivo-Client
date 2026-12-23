"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    CreditCard,
    Heart,
    Package,
    RefreshCw,
    Search,
    ShoppingBag,
    Star,
    Truck,
    type LucideIcon,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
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
import type { Listing } from "@/lib/listings";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface BuyerDashboardStats {
    totalOrders: number;
    amountSpent: number;
    wishlistCount: number;
    recentOrders: Array<{
        _id: string;
        listingTitle: string;
        amount: number;
        status: string;
        paymentStatus: string;
    }>;
    recentReviews: Array<{
        _id: string;
        rating: number;
        comment: string;
        createdAt?: string;
    }>;
}

interface BuyerOrder {
    _id: string;
    listingTitle?: string;
    listingImage?: string;
    amount: number;
    status: string;
    paymentStatus: string;
    createdAt?: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function formatBdt(amount: number) {
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    return `${safeAmount.toLocaleString("en-BD", {
        maximumFractionDigits: 2,
    })} BDT`;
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

function StarRow({ rating }: { rating: number }) {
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
                        "size-3.5",
                        index < rating
                            ? "fill-accent text-accent"
                            : "text-border",
                    )}
                />
            ))}
        </span>
    );
}

function WishlistMini({ listing }: { listing: Listing }) {
    const title = listing.title?.trim() || "Untitled listing";
    const isAvailable = listing.status === "approved";
    const unavailableLabel =
        listing.status === "sold" ? "Sold" : "Unavailable";

    const content = (
        <>
            <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={listing.images?.[0] || "/file.svg"}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={cn(
                        "size-full object-cover",
                        !isAvailable && "opacity-55 grayscale",
                    )}
                />
            </span>
            <div className="min-w-0 flex-1">
                <p
                    className={cn(
                        "truncate text-sm font-medium",
                        !isAvailable && "text-muted-foreground",
                    )}
                >
                    {title}
                </p>
                <p
                    className={cn(
                        "mt-0.5 truncate text-xs font-semibold tabular-nums",
                        isAvailable
                            ? "text-primary"
                            : "text-muted-foreground",
                    )}
                >
                    {formatBdt(listing.price)}
                    {!isAvailable && (
                        <span className="ml-1.5 font-medium text-muted-foreground">
                            · {unavailableLabel}
                        </span>
                    )}
                </p>
            </div>
            {isAvailable && (
                <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:wishlist:translate-x-0.5"
                />
            )}
        </>
    );

    const baseClass =
        "-mx-2 flex items-center gap-3 rounded-xl p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30";

    return isAvailable ? (
        <Link
            href={`/listings/${listing._id}`}
            className={cn(baseClass, "group/wishlist hover:bg-muted/50")}
        >
            {content}
        </Link>
    ) : (
        <div className={cn(baseClass, "opacity-80")}>{content}</div>
    );
}

interface SummaryCardConfig {
    label: string;
    value: string | number;
    hint: string;
    icon: LucideIcon;
    href: string;
}

function StatsLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your dashboard...</span>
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
                            {Array.from({ length: 2 }).map((_, index) => (
                                <div key={index} className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-3 w-20" />
                                    </div>
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-3/4" />
                                </div>
                            ))}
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
                            {Array.from({ length: 3 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3"
                                >
                                    <Skeleton className="size-11 shrink-0 rounded-lg" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-2/3" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </section>
            </div>
        </div>
    );
}

export default function UserDashboardPage() {
    const statsQuery = useQuery({
        queryKey: ["dashboard", "user", "stats"],
        queryFn: () =>
            bffGet<{ stats: BuyerDashboardStats }>("/orders/mine/stats"),
    });
    const ordersQuery = useQuery({
        queryKey: ["orders", "mine"],
        queryFn: () =>
            bffGet<{ orders: BuyerOrder[] }>("/orders/mine"),
    });
    const wishlistQuery = useQuery({
        queryKey: ["wishlist"],
        queryFn: () =>
            bffGet<{ listings: Listing[] }>("/users/wishlist"),
    });

    const stats = statsQuery.data?.stats;
    const orders = useMemo(
        () => ordersQuery.data?.orders ?? [],
        [ordersQuery.data?.orders],
    );
    const wishlist = useMemo(
        () => wishlistQuery.data?.listings ?? [],
        [wishlistQuery.data?.listings],
    );

    const isLoading =
        statsQuery.isLoading ||
        ordersQuery.isLoading ||
        wishlistQuery.isLoading;
    const isError =
        statsQuery.isError || ordersQuery.isError || wishlistQuery.isError;
    const isRefreshing =
        statsQuery.isFetching ||
        ordersQuery.isFetching ||
        wishlistQuery.isFetching;

    const activeOrders = useMemo(
        () =>
            orders.filter((order) =>
                ["pending", "confirmed", "shipped"].includes(order.status),
            ),
        [orders],
    );

    const pendingPaymentOrders = useMemo(
        () =>
            orders.filter(
                (order) =>
                    order.paymentStatus !== "paid" &&
                    ["pending", "unpaid"].includes(order.status),
            ),
        [orders],
    );

    const shippedOrders = useMemo(
        () => orders.filter((order) => order.status === "shipped"),
        [orders],
    );

    const actionItems = useMemo(() => {
        const items: Array<{
            key: string;
            label: string;
            description: string;
            count: number;
            href: string;
            icon: LucideIcon;
            iconClass: string;
        }> = [];

        if (pendingPaymentOrders.length > 0) {
            const first = pendingPaymentOrders[0];
            items.push({
                key: "payment",
                label: "Payment due",
                description:
                    pendingPaymentOrders.length === 1
                        ? first.listingTitle || "Marketplace order"
                        : `${pendingPaymentOrders.length} orders awaiting payment`,
                count: pendingPaymentOrders.length,
                href: `/dashboard/user/orders/${first._id}`,
                icon: CreditCard,
                iconClass: "bg-destructive/10 text-destructive",
            });
        }

        if (shippedOrders.length > 0) {
            const first = shippedOrders[0];
            items.push({
                key: "shipped",
                label: "Confirm delivery",
                description:
                    shippedOrders.length === 1
                        ? first.listingTitle || "Marketplace order"
                        : `${shippedOrders.length} shipped orders ready to confirm`,
                count: shippedOrders.length,
                href: `/dashboard/user/orders/${first._id}`,
                icon: Truck,
                iconClass: "bg-primary/10 text-primary",
            });
        }

        return items;
    }, [pendingPaymentOrders, shippedOrders]);

    const summaryCards: SummaryCardConfig[] = stats
        ? [
              {
                  label: "Total orders",
                  value: stats.totalOrders,
                  hint: "All time",
                  icon: ShoppingBag,
                  href: "/dashboard/user/orders",
              },
              {
                  label: "Active orders",
                  value: activeOrders.length,
                  hint: "In progress",
                  icon: Package,
                  href: "/dashboard/user/orders",
              },
              {
                  label: "Amount spent",
                  value: formatBdt(stats.amountSpent),
                  hint: "Paid orders",
                  icon: CreditCard,
                  href: "/dashboard/user/orders",
              },
              {
                  label: "Saved listings",
                  value: stats.wishlistCount,
                  hint: "In your wishlist",
                  icon: Heart,
                  href: "/dashboard/user/wishlist",
              },
          ]
        : [];

    const recentOrders = orders.slice(0, 4);
    const recentReviews = stats?.recentReviews.slice(0, 2) ?? [];
    const wishlistPreview = wishlist.slice(0, 3);

    function refreshAll() {
        void statsQuery.refetch();
        void ordersQuery.refetch();
        void wishlistQuery.refetch();
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="Buyer Dashboard"
                    description="Track purchases, saved listings, and reviews from one place."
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
                        render={<Link href="/browse" />}
                    >
                        <Search aria-hidden="true" />
                        Browse listings
                    </Button>
                </DashboardPageHeader>

                {isLoading ? (
                    <StatsLoadingSkeleton />
                ) : isError || !stats ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load your dashboard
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
                            aria-label="Buyer summary"
                            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                        >
                            {summaryCards.map(
                                (
                                    { label, value, hint, icon: Icon, href },
                                    index,
                                ) => (
                                    <motion.div
                                        key={label}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: 0.3,
                                            delay: index * 0.04,
                                            ease: EASE_OUT,
                                        }}
                                        className="min-w-0"
                                    >
                                        <Link
                                            href={href}
                                            className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                        >
                                            <Card
                                                size="sm"
                                                className="h-full rounded-2xl shadow-xs transition-shadow duration-200 group-hover:shadow-md"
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
                                                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                            {hint}
                                                        </p>
                                                    </div>
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                                                        <Icon
                                                            aria-hidden="true"
                                                            className="size-5"
                                                        />
                                                    </span>
                                                </CardContent>
                                            </Card>
                                        </Link>
                                    </motion.div>
                                ),
                            )}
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
                                <Card className="h-full rounded-2xl shadow-xs">
                                    <CardHeader>
                                        <div>
                                            <CardTitle className="font-display text-lg">
                                                Recent orders
                                            </CardTitle>
                                            <CardDescription>
                                                Your latest purchases and their
                                                status
                                            </CardDescription>
                                        </div>
                                        <CardAction>
                                            <Link
                                                href="/dashboard/user/orders"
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
                                                        href={`/dashboard/user/orders/${order._id}`}
                                                        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                                    >
                                                        {order.listingImage ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img
                                                                src={
                                                                    order.listingImage
                                                                }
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
                                                            <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
                                                                {
                                                                    formatBdt(
                                                                        order.amount,
                                                                    )
                                                                }
                                                                <span
                                                                    aria-hidden="true"
                                                                    className="mx-1.5"
                                                                >
                                                                    ·
                                                                </span>
                                                                {formatDate(
                                                                    order.createdAt,
                                                                )}
                                                            </p>
                                                        </div>
                                                        <div className="flex shrink-0 flex-col items-end gap-1">
                                                            <Badge
                                                                variant="outline"
                                                                className={cn(
                                                                    "h-6 capitalize",
                                                                    orderStatusClass(
                                                                        order.status,
                                                                    ),
                                                                )}
                                                            >
                                                                {order.status}
                                                            </Badge>
                                                            {order.paymentStatus !==
                                                                "paid" &&
                                                                order.status !==
                                                                    "cancelled" &&
                                                                order.status !==
                                                                    "refunded" && (
                                                                    <span className="text-[11px] font-medium text-destructive">
                                                                        Payment
                                                                        due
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
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Your purchases will appear
                                                    here.
                                                </p>
                                                <Button
                                                    nativeButton={false}
                                                    variant="outline"
                                                    size="sm"
                                                    render={
                                                        <Link href="/browse" />
                                                    }
                                                    className="mt-4 h-9 rounded-xl"
                                                >
                                                    Browse listings
                                                </Button>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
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
                                <Card className="h-full rounded-2xl shadow-xs">
                                    <CardHeader>
                                        <div>
                                            <CardTitle className="font-display text-lg">
                                                Needs attention
                                            </CardTitle>
                                            <CardDescription>
                                                Payments and deliveries that
                                                need you
                                            </CardDescription>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        {actionItems.length ? (
                                            <div className="space-y-2">
                                                {actionItems.map((item) => {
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
                                                                        {
                                                                            item.label
                                                                        }
                                                                    </p>
                                                                    {item.count >
                                                                        1 && (
                                                                        <Badge
                                                                            variant="secondary"
                                                                            className="h-5 px-1.5 text-[11px] tabular-nums"
                                                                        >
                                                                            {
                                                                                item.count
                                                                            }
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                                    {
                                                                        item.description
                                                                    }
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
                                        ) : orders.length > 0 ? (
                                            <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-3 ring-1 ring-primary/10">
                                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                                    <CheckCircle2
                                                        aria-hidden="true"
                                                        className="size-5"
                                                    />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold">
                                                        You&apos;re all caught
                                                        up
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                                        No payments or deliveries
                                                        need attention.
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
                                                <Package
                                                    aria-hidden="true"
                                                    className="size-5 text-muted-foreground"
                                                />
                                                <p className="mt-2 text-sm font-medium">
                                                    Nothing to action
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Active orders will show up
                                                    here.
                                                </p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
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
                                <Card className="h-full rounded-2xl shadow-xs">
                                    <CardHeader>
                                        <div>
                                            <CardTitle className="font-display text-lg">
                                                Recent reviews
                                            </CardTitle>
                                            <CardDescription>
                                                Feedback you have shared
                                            </CardDescription>
                                        </div>
                                        <CardAction>
                                            <Link
                                                href="/dashboard/user/reviews"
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
                                        {recentReviews.length ? (
                                            <div className="space-y-3">
                                                {recentReviews.map(
                                                    (review, index) => (
                                                        <div
                                                            key={review._id}
                                                            className={cn(
                                                                "border-border/70",
                                                                index > 0 &&
                                                                    "border-t pt-3",
                                                            )}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <StarRow
                                                                    rating={
                                                                        review.rating
                                                                    }
                                                                />
                                                                <time className="text-xs text-muted-foreground">
                                                                    {formatDate(
                                                                        review.createdAt,
                                                                    )}
                                                                </time>
                                                            </div>
                                                            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                                                                {review.comment}
                                                            </p>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
                                                <Star
                                                    aria-hidden="true"
                                                    className="size-5 text-muted-foreground"
                                                />
                                                <p className="mt-2 text-sm font-medium">
                                                    No reviews yet
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Reviews appear after a
                                                    delivered order.
                                                </p>
                                                <Button
                                                    nativeButton={false}
                                                    variant="outline"
                                                    size="sm"
                                                    render={
                                                        <Link href="/dashboard/user/orders" />
                                                    }
                                                    className="mt-4 h-9 rounded-xl"
                                                >
                                                    View orders
                                                </Button>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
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
                                <Card className="h-full rounded-2xl shadow-xs">
                                    <CardHeader>
                                        <div>
                                            <CardTitle className="font-display text-lg">
                                                Wishlist
                                            </CardTitle>
                                            <CardDescription>
                                                Saved listings ready to
                                                revisit
                                            </CardDescription>
                                        </div>
                                        <CardAction>
                                            <Link
                                                href="/dashboard/user/wishlist"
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
                                        {wishlistPreview.length ? (
                                            <div className="space-y-1">
                                                {wishlistPreview.map(
                                                    (listing) => (
                                                        <WishlistMini
                                                            key={listing._id}
                                                            listing={listing}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-4 py-7 text-center">
                                                <Heart
                                                    aria-hidden="true"
                                                    className="size-5 text-muted-foreground"
                                                />
                                                <p className="mt-2 text-sm font-medium">
                                                    Nothing saved yet
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Tap the heart on a listing
                                                    to save it here.
                                                </p>
                                                <Button
                                                    nativeButton={false}
                                                    variant="outline"
                                                    size="sm"
                                                    render={
                                                        <Link href="/browse" />
                                                    }
                                                    className="mt-4 h-9 rounded-xl"
                                                >
                                                    Browse listings
                                                </Button>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </motion.div>
                        </section>
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
