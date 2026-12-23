"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    Check,
    CheckCircle2,
    Clock,
    CreditCard,
    Package,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Truck,
    Undo2,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type OrderStatus =
    | "pending"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";
type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";
type StatusFilter = "all" | OrderStatus;

interface Order {
    _id: string;
    listingTitle: string;
    listingImage?: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    createdAt?: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "refunded", label: "Refunded" },
];

const PROGRESS_STEPS = [
    { label: "Placed", status: "pending" },
    { label: "Confirmed", status: "confirmed" },
    { label: "Shipped", status: "shipped" },
    { label: "Delivered", status: "delivered" },
] as const;

const STATUS_STEP_INDEX: Partial<Record<OrderStatus, number>> = {
    pending: 0,
    confirmed: 1,
    shipped: 2,
    delivered: 3,
};

const STATUS_META: Record<
    OrderStatus,
    {
        label: string;
        icon: LucideIcon;
        badgeClassName: string;
        guidance: string;
    }
> = {
    pending: {
        label: "Pending",
        icon: Clock,
        badgeClassName:
            "border-accent/40 bg-accent/10 text-accent-foreground",
        guidance: "Complete payment to move this order forward.",
    },
    confirmed: {
        label: "Confirmed",
        icon: Package,
        badgeClassName: "border-primary/20 bg-primary/5 text-primary",
        guidance: "The seller is preparing your order for shipment.",
    },
    shipped: {
        label: "Shipped",
        icon: Truck,
        badgeClassName: "border-primary/25 bg-primary/10 text-primary",
        guidance: "Your order is on the way. Mark it delivered when it arrives.",
    },
    delivered: {
        label: "Delivered",
        icon: CheckCircle2,
        badgeClassName: "border-primary/20 bg-primary/5 text-primary",
        guidance: "Order complete. You can leave a review from the order details.",
    },
    cancelled: {
        label: "Cancelled",
        icon: XCircle,
        badgeClassName:
            "border-destructive/25 bg-destructive/10 text-destructive",
        guidance: "This order was cancelled and is no longer active.",
    },
    refunded: {
        label: "Refunded",
        icon: Undo2,
        badgeClassName:
            "border-accent/40 bg-accent/10 text-accent-foreground",
        guidance: "This order was refunded.",
    },
};

const FALLBACK_STATUS = {
    label: "Order",
    icon: ShoppingBag,
    badgeClassName: "text-muted-foreground",
    guidance: "View order details for the latest status.",
};

function formatBdt(amount: number) {
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    return `${safeAmount.toLocaleString("en-BD", {
        maximumFractionDigits: 2,
    })} BDT`;
}

function formatOrderDate(dateStr?: string) {
    if (!dateStr) return "Date unavailable";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function shortOrderId(id: string) {
    return `#${id.slice(-8).toUpperCase()}`;
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
    const meta = STATUS_META[status] ?? FALLBACK_STATUS;
    const Icon = meta.icon;

    return (
        <Badge
            variant="outline"
            className={cn(
                "h-6 gap-1.5 px-2.5 capitalize",
                meta.badgeClassName,
            )}
        >
            <Icon aria-hidden="true" className="size-3" />
            {meta.label}
        </Badge>
    );
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
    if (status === "paid") {
        return (
            <Badge
                variant="outline"
                className="h-6 gap-1.5 border-primary/25 bg-primary/5 px-2.5 capitalize text-primary"
            >
                <CreditCard aria-hidden="true" className="size-3" />
                Paid
            </Badge>
        );
    }

    if (status === "failed") {
        return (
            <Badge variant="destructive" className="h-6 gap-1.5 px-2.5 capitalize">
                <XCircle aria-hidden="true" className="size-3" />
                Failed
            </Badge>
        );
    }

    if (status === "refunded") {
        return (
            <Badge
                variant="outline"
                className="h-6 gap-1.5 border-accent/40 bg-accent/10 px-2.5 capitalize text-accent-foreground"
            >
                <Undo2 aria-hidden="true" className="size-3" />
                Refunded
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="h-6 gap-1.5 px-2.5 capitalize text-muted-foreground"
        >
            <Clock aria-hidden="true" className="size-3" />
            Unpaid
        </Badge>
    );
}

function OrderProgress({ status }: { status: OrderStatus }) {
    const currentIndex = STATUS_STEP_INDEX[status] ?? 0;

    return (
        <ol
            aria-label="Order progress"
            className="mt-4 flex items-start"
        >
            {PROGRESS_STEPS.map((step, index) => {
                const isDone = index < currentIndex || status === "delivered";
                const isCurrent =
                    index === currentIndex && status !== "delivered";
                const isReached = index <= currentIndex;

                return (
                    <li
                        key={step.label}
                        aria-current={isCurrent ? "step" : undefined}
                        className="relative flex flex-1 flex-col items-center text-center"
                    >
                        {index > 0 && (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2 transition-colors",
                                    isReached ? "bg-primary" : "bg-border",
                                )}
                            />
                        )}
                        <span
                            className={cn(
                                "relative z-10 grid size-6 place-items-center rounded-full border text-xs font-semibold transition-colors",
                                isDone
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : isCurrent
                                      ? "border-primary bg-background text-primary ring-4 ring-primary/10"
                                      : "border-border bg-background text-muted-foreground",
                            )}
                        >
                            {isDone ? (
                                <Check
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            ) : isCurrent ? (
                                <span
                                    aria-hidden="true"
                                    className="size-2 rounded-full bg-primary"
                                />
                            ) : (
                                index + 1
                            )}
                        </span>
                        <span
                            className={cn(
                                "mt-1.5 text-xs font-medium",
                                isCurrent || isDone
                                    ? "text-foreground"
                                    : "text-muted-foreground",
                            )}
                        >
                            {step.label}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

function OrderCard({ order, index }: { order: Order; index: number }) {
    const meta = STATUS_META[order.status] ?? FALLBACK_STATUS;
    const StatusIcon = meta.icon;
    const title = order.listingTitle?.trim() || "Marketplace item";
    const href = `/dashboard/user/orders/${order._id}`;
    const requiresPayment =
        order.status === "pending" && order.paymentStatus !== "paid";
    const isClosed =
        order.status === "cancelled" || order.status === "refunded";
    const actionLabel = requiresPayment
        ? "Complete payment"
        : order.status === "shipped"
          ? "Track order"
          : "View details";
    const guidance = requiresPayment
        ? "Complete payment to confirm your order."
        : meta.guidance;

    return (
        <motion.article
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.25,
                delay: Math.min(index, 6) * 0.03,
                ease: EASE_OUT,
            }}
        >
            <Card className="rounded-2xl shadow-xs transition-shadow duration-200 hover:shadow-md sm:py-5">
                <CardContent className="sm:px-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                        <div className="flex min-w-0 flex-1 gap-4">
                            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border sm:size-24">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={order.listingImage || "/file.svg"}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    className="size-full object-cover"
                                />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                    <span className="font-mono font-medium text-foreground/80">
                                        {shortOrderId(order._id)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <time dateTime={order.createdAt || undefined}>
                                        {formatOrderDate(order.createdAt)}
                                    </time>
                                </div>
                                <h2 className="mt-1.5 font-display text-base font-semibold leading-snug sm:text-lg">
                                    <Link
                                        href={href}
                                        className="line-clamp-2 rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        {title}
                                    </Link>
                                </h2>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <OrderStatusBadge status={order.status} />
                                    <PaymentStatusBadge
                                        status={order.paymentStatus}
                                    />
                                </div>
                                <p className="mt-2.5 font-display text-lg font-bold tabular-nums text-foreground">
                                    {formatBdt(order.amount)}
                                </p>
                            </div>
                        </div>
                        <div className="shrink-0 md:w-40">
                            <Button
                                nativeButton={false}
                                variant={
                                    requiresPayment ? "default" : "outline"
                                }
                                size="lg"
                                render={
                                    <Link
                                        href={href}
                                        aria-label={`${actionLabel} for ${title}`}
                                    />
                                }
                                className="h-10 w-full rounded-xl"
                            >
                                {requiresPayment && (
                                    <CreditCard aria-hidden="true" />
                                )}
                                {actionLabel}
                                {!requiresPayment && (
                                    <ArrowRight aria-hidden="true" />
                                )}
                            </Button>
                        </div>
                    </div>

                    {isClosed ? (
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-muted-foreground">
                            <StatusIcon
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0"
                            />
                            <p className="text-xs leading-relaxed sm:text-sm">
                                {guidance}
                            </p>
                        </div>
                    ) : (
                        <div className="mt-4 border-t border-border/70 pt-4">
                            <p className="text-xs text-muted-foreground sm:text-sm">
                                {guidance}
                            </p>
                            <OrderProgress status={order.status} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.article>
    );
}

function OrdersLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your orders...</span>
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
                                </div>
                                <Skeleton className="size-10 shrink-0 rounded-xl" />
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <div className="flex gap-2 overflow-hidden">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-9 w-20 shrink-0 rounded-full"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Card
                            key={index}
                            className="rounded-2xl shadow-xs sm:py-5"
                        >
                            <CardContent className="sm:px-5">
                                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                                    <div className="flex min-w-0 flex-1 gap-4">
                                        <Skeleton className="size-20 shrink-0 rounded-xl sm:size-24" />
                                        <div className="min-w-0 flex-1 space-y-2.5 py-1">
                                            <Skeleton className="h-3 w-32" />
                                            <Skeleton className="h-5 w-3/4" />
                                            <Skeleton className="h-6 w-36 rounded-full" />
                                            <Skeleton className="h-5 w-24" />
                                        </div>
                                    </div>
                                    <Skeleton className="hidden h-10 w-40 rounded-xl md:block" />
                                </div>
                                <div className="mt-4 space-y-3 border-t border-border/70 pt-4">
                                    <Skeleton className="h-3 w-56 max-w-full" />
                                    <div className="flex items-start justify-between gap-2">
                                        {Array.from({ length: 4 }).map(
                                            (_, stepIndex) => (
                                                <div
                                                    key={stepIndex}
                                                    className="flex flex-1 flex-col items-center gap-2"
                                                >
                                                    <Skeleton className="size-6 rounded-full" />
                                                    <Skeleton className="h-3 w-14" />
                                                </div>
                                            ),
                                        )}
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

function OrdersErrorState({
    isRetrying,
    onRetry,
}: {
    isRetrying: boolean;
    onRetry: () => void;
}) {
    return (
        <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-12">
                <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold sm:text-xl">
                    Could not load your orders
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    Check your connection and try again. Your orders are safe.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-10 rounded-xl"
                    disabled={isRetrying}
                    onClick={onRetry}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={cn("size-4", isRetrying && "animate-spin")}
                    />
                    Try again
                </Button>
            </CardContent>
        </Card>
    );
}

function EmptyOrdersState() {
    return (
        <Card className="rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-12">
                <span className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <ShoppingBag aria-hidden="true" className="size-7" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">
                    No orders yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    When you purchase something on Phirivo, you can track its
                    payment and delivery progress here.
                </p>
                <Button
                    nativeButton={false}
                    size="lg"
                    render={<Link href="/browse" />}
                    className="mt-6 h-10 rounded-xl"
                >
                    <Search aria-hidden="true" />
                    Browse listings
                </Button>
            </CardContent>
        </Card>
    );
}

function NoMatchingOrdersState({ onReset }: { onReset: () => void }) {
    return (
        <Card className="rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-12">
                <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                    <Search aria-hidden="true" className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    No matching orders
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    Try a different search term or clear the status filter.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-10 rounded-xl"
                    onClick={onReset}
                >
                    <RotateCcw aria-hidden="true" className="size-4" />
                    Clear filters
                </Button>
            </CardContent>
        </Card>
    );
}

export default function UserOrdersPage() {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

    const ordersQuery = useQuery({
        queryKey: ["orders", "mine"],
        queryFn: () => bffGet<{ orders: Order[] }>("/orders/mine"),
    });

    const allOrders = useMemo(
        () => ordersQuery.data?.orders ?? [],
        [ordersQuery.data?.orders],
    );

    const statusCounts = useMemo(() => {
        const counts: Record<StatusFilter, number> = {
            all: allOrders.length,
            pending: 0,
            confirmed: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0,
            refunded: 0,
        };

        for (const order of allOrders) {
            if (order.status in counts) {
                counts[order.status] += 1;
            }
        }

        return counts;
    }, [allOrders]);

    const summaryCards = useMemo(() => {
        let inProgress = 0;
        let delivered = 0;
        let totalPaid = 0;

        for (const order of allOrders) {
            if (
                order.status === "pending" ||
                order.status === "confirmed" ||
                order.status === "shipped"
            ) {
                inProgress += 1;
            }
            if (order.status === "delivered") {
                delivered += 1;
            }
            if (order.paymentStatus === "paid") {
                totalPaid += order.amount || 0;
            }
        }

        return [
            {
                label: "Total orders",
                value: allOrders.length,
                icon: ShoppingBag,
            },
            {
                label: "In progress",
                value: inProgress,
                icon: Package,
            },
            {
                label: "Delivered",
                value: delivered,
                icon: CheckCircle2,
            },
            {
                label: "Total paid",
                value: formatBdt(totalPaid),
                icon: CreditCard,
            },
        ];
    }, [allOrders]);

    const filteredOrders = useMemo(() => {
        const query = search.trim().toLowerCase();

        return allOrders.filter((order) => {
            if (statusFilter !== "all" && order.status !== statusFilter) {
                return false;
            }
            if (!query) return true;

            const searchable = [
                order._id,
                shortOrderId(order._id),
                order.listingTitle,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return searchable.includes(query);
        });
    }, [allOrders, search, statusFilter]);

    const hasActiveFilters =
        Boolean(search.trim()) || statusFilter !== "all";

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="My Orders"
                    description="Track payments, delivery progress, and every purchase from one place."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={ordersQuery.isFetching}
                        onClick={() => void ordersQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                ordersQuery.isFetching && "animate-spin",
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

                {ordersQuery.isLoading ? (
                    <OrdersLoadingSkeleton />
                ) : ordersQuery.isError ? (
                    <OrdersErrorState
                        isRetrying={ordersQuery.isFetching}
                        onRetry={() => void ordersQuery.refetch()}
                    />
                ) : (
                    <>
                        <section
                            aria-label="Order summary"
                            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                        >
                            {summaryCards.map(
                                ({ label, value, icon: Icon }, index) => (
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
                                        <Card
                                            size="sm"
                                            className="h-full rounded-2xl shadow-xs"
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
                                                </div>
                                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                                    <Icon
                                                        aria-hidden="true"
                                                        className="size-5"
                                                    />
                                                </span>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ),
                            )}
                        </section>

                        <motion.section
                            aria-label="Filter orders"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.1,
                                ease: EASE_OUT,
                            }}
                        >
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="space-y-4">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                        <div className="relative min-w-0 flex-1">
                                            <Search
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <Input
                                                value={search}
                                                onChange={(event) =>
                                                    setSearch(event.target.value)
                                                }
                                                placeholder="Search by item name or order ID..."
                                                aria-label="Search orders by item name or order ID"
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
                                                Reset filters
                                            </Button>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="hide-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                                            {STATUS_FILTERS.map((item) => {
                                                const isActive =
                                                    statusFilter === item.value;
                                                const count =
                                                    statusCounts[item.value];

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
                                                            "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                                            isActive
                                                                ? "border-primary bg-primary text-primary-foreground"
                                                                : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
                                                        )}
                                                    >
                                                        {item.label}
                                                        <span
                                                            className={cn(
                                                                "min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs leading-none font-semibold tabular-nums",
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
                                        <p
                                            aria-live="polite"
                                            className="shrink-0 text-xs font-medium text-muted-foreground"
                                        >
                                            Showing{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {filteredOrders.length}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {allOrders.length}
                                            </span>{" "}
                                            orders
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.section>

                        <section
                            aria-label="Order history"
                            className="space-y-3"
                        >
                            {filteredOrders.length > 0 ? (
                                filteredOrders.map((order, index) => (
                                    <OrderCard
                                        key={order._id}
                                        order={order}
                                        index={index}
                                    />
                                ))
                            ) : allOrders.length === 0 ? (
                                <EmptyOrdersState />
                            ) : (
                                <NoMatchingOrdersState onReset={resetFilters} />
                            )}
                        </section>
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
