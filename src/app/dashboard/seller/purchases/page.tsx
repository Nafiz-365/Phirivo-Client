"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpDown,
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
import { formatBdt } from "@/lib/profile";
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type OrderStatus =
    | "pending"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";

type PaymentStatus = "paid" | "unpaid" | "failed" | "refunded";

type PurchasesFilter =
    | "all"
    | "to-pay"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "closed";

type PurchasesSort = "newest" | "oldest" | "amount-desc" | "amount-asc";

interface Order {
    _id: string;
    listingTitle: string;
    listingImage?: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    createdAt?: string;
    updatedAt?: string;
}

interface PurchaseStatusMeta {
    label: string;
    icon: LucideIcon;
    badgeClass: string;
    guidance: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FILTER_ORDER: PurchasesFilter[] = [
    "all",
    "to-pay",
    "confirmed",
    "shipped",
    "delivered",
    "closed",
];

const FILTER_LABELS: Record<PurchasesFilter, string> = {
    all: "All",
    "to-pay": "To pay",
    confirmed: "Preparing",
    shipped: "Shipped",
    delivered: "Delivered",
    closed: "Closed",
};

const SORT_OPTIONS: Array<{ value: PurchasesSort; label: string }> = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "amount-desc", label: "Amount: high to low" },
    { value: "amount-asc", label: "Amount: low to high" },
];

const PROGRESS_STEPS = ["Placed", "Confirmed", "Shipped", "Delivered"] as const;

const STATUS_STEP_INDEX: Partial<Record<OrderStatus, number>> = {
    pending: 0,
    confirmed: 1,
    shipped: 2,
    delivered: 3,
};

const STATUS_META: Record<OrderStatus, PurchaseStatusMeta> = {
    pending: {
        label: "Awaiting payment",
        icon: Clock,
        badgeClass: "border-accent/40 bg-accent/10 text-accent-foreground",
        guidance: "Complete payment to move this order forward.",
    },
    confirmed: {
        label: "Preparing",
        icon: Package,
        badgeClass: "border-primary/25 bg-primary/5 text-primary",
        guidance: "The seller is preparing your order for shipment.",
    },
    shipped: {
        label: "Shipped",
        icon: Truck,
        badgeClass: "border-primary/25 bg-primary/10 text-primary",
        guidance: "Your order is on the way. Mark it delivered when it arrives.",
    },
    delivered: {
        label: "Delivered",
        icon: CheckCircle2,
        badgeClass: "border-primary/20 bg-primary/5 text-primary",
        guidance: "Order complete. You can leave a review from the order details.",
    },
    cancelled: {
        label: "Cancelled",
        icon: XCircle,
        badgeClass:
            "border-destructive/25 bg-destructive/10 text-destructive",
        guidance: "This order was cancelled and is no longer active.",
    },
    refunded: {
        label: "Refunded",
        icon: Undo2,
        badgeClass: "border-accent/40 bg-accent/10 text-accent-foreground",
        guidance: "This order was refunded.",
    },
};

const FALLBACK_STATUS_META: PurchaseStatusMeta = {
    label: "Order",
    icon: ShoppingBag,
    badgeClass: "border-border bg-muted text-muted-foreground",
    guidance: "Open the order details for the latest status.",
};

function isAwaitingPayment(order: Order) {
    return order.status === "pending" && order.paymentStatus !== "paid";
}

function isPreparing(order: Order) {
    return (
        order.status === "confirmed" ||
        (order.status === "pending" && order.paymentStatus === "paid")
    );
}

function orderMatchesFilter(order: Order, filter: PurchasesFilter) {
    switch (filter) {
        case "all":
            return true;
        case "to-pay":
            return isAwaitingPayment(order);
        case "confirmed":
            return isPreparing(order);
        case "shipped":
            return order.status === "shipped";
        case "delivered":
            return order.status === "delivered";
        case "closed":
            return order.status === "cancelled" || order.status === "refunded";
    }
}

function getOrderMeta(order: Order): PurchaseStatusMeta {
    if (
        order.status === "pending" &&
        order.paymentStatus === "paid"
    ) {
        return {
            ...STATUS_META.confirmed,
            guidance:
                "Payment received. The seller is preparing your order for shipment.",
        };
    }
    return STATUS_META[order.status] ?? FALLBACK_STATUS_META;
}

function orderAmount(order: Order) {
    return Number.isFinite(order.amount) ? order.amount : 0;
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

function timeValue(dateStr?: string) {
    if (!dateStr) return 0;
    const time = new Date(dateStr).getTime();
    return Number.isFinite(time) ? time : 0;
}

function shortOrderId(id?: string) {
    if (!id) return "#ORDER";
    return `#${id.slice(-8).toUpperCase()}`;
}

function OrderStatusBadge({ order }: { order: Order }) {
    const meta = getOrderMeta(order);
    const Icon = meta.icon;

    return (
        <Badge
            variant="outline"
            className={cn("h-6 gap-1.5 rounded-full px-2.5", meta.badgeClass)}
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
                className="h-6 gap-1.5 rounded-full border-primary/25 bg-primary/5 px-2.5 text-primary"
            >
                <CreditCard aria-hidden="true" className="size-3" />
                Paid
            </Badge>
        );
    }

    if (status === "failed") {
        return (
            <Badge
                variant="outline"
                className="h-6 gap-1.5 rounded-full border-destructive/25 bg-destructive/10 px-2.5 text-destructive"
            >
                <XCircle aria-hidden="true" className="size-3" />
                Failed
            </Badge>
        );
    }

    if (status === "refunded") {
        return (
            <Badge
                variant="outline"
                className="h-6 gap-1.5 rounded-full border-accent/40 bg-accent/10 px-2.5 text-accent-foreground"
            >
                <Undo2 aria-hidden="true" className="size-3" />
                Refunded
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="h-6 gap-1.5 rounded-full border-border bg-muted/50 px-2.5 text-muted-foreground"
        >
            <Clock aria-hidden="true" className="size-3" />
            Unpaid
        </Badge>
    );
}

function OrderProgress({ order }: { order: Order }) {
    const progressStatus = isPreparing(order) ? "confirmed" : order.status;
    const currentIndex = STATUS_STEP_INDEX[progressStatus] ?? 0;
    const isDelivered = order.status === "delivered";

    return (
        <ol aria-label="Order progress" className="mt-4 flex items-start">
            {PROGRESS_STEPS.map((label, index) => {
                const isDone = index < currentIndex || isDelivered;
                const isCurrent = index === currentIndex && !isDelivered;
                const isReached = index <= currentIndex;

                return (
                    <li
                        key={label}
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
                            {label}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

function OrderCard({ order, index }: { order: Order; index: number }) {
    const meta = getOrderMeta(order);
    const StatusIcon = meta.icon;
    const title = order.listingTitle?.trim() || "Marketplace item";
    const amount = orderAmount(order);
    const href = `/dashboard/user/orders/${order._id}`;
    const requiresPayment = isAwaitingPayment(order);
    const isClosed =
        order.status === "cancelled" || order.status === "refunded";
    const actionLabel = requiresPayment
        ? "Complete payment"
        : order.status === "shipped"
          ? "Track order"
          : "View details";
    const titleId = `purchase-title-${order._id}`;
    const duplicateRefundBadge =
        order.status === "refunded" && order.paymentStatus === "refunded";
    const guidance = requiresPayment
        ? "Complete payment to confirm your order."
        : meta.guidance;

    return (
        <motion.article
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.3,
                delay: Math.min(index, 5) * 0.03,
                ease: EASE_OUT,
            }}
            className="min-w-0"
        >
            <Card className="rounded-2xl shadow-xs transition-shadow duration-200 hover:shadow-md sm:py-5">
                <CardContent className="sm:px-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                        <div className="flex min-w-0 flex-1 gap-4">
                            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border sm:size-24">
                                {order.listingImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={order.listingImage}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <span className="grid size-full place-items-center text-muted-foreground">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-6"
                                        />
                                    </span>
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                    <span className="font-mono font-medium text-foreground/80">
                                        {shortOrderId(order._id)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <time
                                        dateTime={order.createdAt || undefined}
                                    >
                                        {formatOrderDate(order.createdAt)}
                                    </time>
                                </div>
                                <h2
                                    id={titleId}
                                    className="mt-1.5 line-clamp-2 font-display text-base font-semibold leading-snug sm:text-lg"
                                >
                                    <Link
                                        href={href}
                                        className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        {title}
                                    </Link>
                                </h2>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <OrderStatusBadge order={order} />
                                    {!duplicateRefundBadge && (
                                        <PaymentStatusBadge
                                            status={order.paymentStatus}
                                        />
                                    )}
                                </div>
                                <p
                                    title={formatBdt(amount)}
                                    className="mt-2.5 font-display text-lg font-bold tabular-nums text-foreground"
                                >
                                    {formatBdt(amount)}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-2 md:w-44">
                            <Button
                                nativeButton={false}
                                variant={
                                    requiresPayment ? "default" : "outline"
                                }
                                size="sm"
                                className="h-10 w-full rounded-xl"
                                render={
                                    <Link
                                        href={href}
                                        aria-label={`${actionLabel} for ${title}`}
                                    />
                                }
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
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-muted-foreground ring-1 ring-border/60">
                            <StatusIcon
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0"
                            />
                            <p className="text-xs leading-5 sm:text-sm">
                                {guidance}
                            </p>
                        </div>
                    ) : (
                        <div className="mt-4 border-t border-border/70 pt-4">
                            <p className="text-xs leading-5 text-muted-foreground sm:text-sm">
                                {guidance}
                            </p>
                            <OrderProgress order={order} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.article>
    );
}

function PurchasesLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your purchases...</span>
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
                    <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center">
                            <Skeleton className="h-10 w-full rounded-xl md:max-w-sm" />
                            <Skeleton className="h-10 w-full rounded-xl md:ml-auto md:w-48" />
                        </div>
                        <div className="flex gap-2 overflow-hidden">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-9 w-24 shrink-0 rounded-full"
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
                                            <Skeleton className="h-6 w-40 rounded-full" />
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

function PurchasesErrorState({
    isRetrying,
    onRetry,
}: {
    isRetrying: boolean;
    onRetry: () => void;
}) {
    return (
        <Card className="rounded-2xl border-destructive/25 bg-destructive/5 shadow-xs">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-12">
                <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold sm:text-xl">
                    Could not load your purchases
                </h2>
                <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
                    Check your connection and try again. Your order history is
                    safe.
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
                        className={cn(
                            "size-4",
                            isRetrying && "animate-spin",
                        )}
                    />
                    {isRetrying ? "Retrying..." : "Try again"}
                </Button>
            </CardContent>
        </Card>
    );
}

function EmptyPurchasesState() {
    return (
        <Card className="rounded-2xl border-dashed shadow-xs">
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
                <span className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <ShoppingBag aria-hidden="true" className="size-7" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">
                    No purchases yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
                    Items you buy from other sellers will appear here. Track
                    payment and delivery from one place.
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <Button
                        nativeButton={false}
                        className="h-10 rounded-xl"
                        render={<Link href="/browse" />}
                    >
                        <Search aria-hidden="true" />
                        Browse listings
                    </Button>
                    <Button
                        nativeButton={false}
                        variant="outline"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        My listings
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function NoMatchingPurchasesState({ onReset }: { onReset: () => void }) {
    return (
        <Card className="rounded-2xl border-dashed shadow-xs">
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
                <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                    <Search aria-hidden="true" className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    No matching purchases
                </h2>
                <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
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

export default function SellerPurchasesPage() {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] =
        useState<PurchasesFilter>("all");
    const [sortBy, setSortBy] = useState<PurchasesSort>("newest");

    const purchasesQuery = useQuery({
        queryKey: ["orders", "mine"],
        queryFn: () => bffGet<{ orders: Order[] }>("/orders/mine"),
    });

    const allOrders = useMemo(
        () => purchasesQuery.data?.orders ?? [],
        [purchasesQuery.data?.orders],
    );

    const statusCounts = useMemo(() => {
        const counts: Record<PurchasesFilter, number> = {
            all: allOrders.length,
            "to-pay": 0,
            confirmed: 0,
            shipped: 0,
            delivered: 0,
            closed: 0,
        };

        for (const order of allOrders) {
            if (isAwaitingPayment(order)) counts["to-pay"] += 1;
            if (isPreparing(order)) counts.confirmed += 1;
            if (order.status === "shipped") counts.shipped += 1;
            if (order.status === "delivered") counts.delivered += 1;
            if (order.status === "cancelled" || order.status === "refunded") {
                counts.closed += 1;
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
                isAwaitingPayment(order) ||
                isPreparing(order) ||
                order.status === "shipped"
            ) {
                inProgress += 1;
            }
            if (order.status === "delivered") delivered += 1;
            if (order.paymentStatus === "paid") {
                totalPaid += orderAmount(order);
            }
        }

        return [
            {
                label: "Total purchases",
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
                label: "Total spent",
                value: formatBdt(totalPaid),
                icon: CreditCard,
            },
        ];
    }, [allOrders]);

    const filteredOrders = useMemo(() => {
        const query = search.trim().toLowerCase();

        const filtered = allOrders.filter((order) => {
            if (!orderMatchesFilter(order, statusFilter)) return false;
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

        return filtered.sort((left, right) => {
            if (sortBy === "oldest") {
                return (
                    timeValue(left.createdAt) - timeValue(right.createdAt)
                );
            }
            if (sortBy === "amount-desc") {
                return (
                    orderAmount(right) - orderAmount(left) ||
                    timeValue(right.createdAt) - timeValue(left.createdAt)
                );
            }
            if (sortBy === "amount-asc") {
                return (
                    orderAmount(left) - orderAmount(right) ||
                    timeValue(right.createdAt) - timeValue(left.createdAt)
                );
            }
            return timeValue(right.createdAt) - timeValue(left.createdAt);
        });
    }, [allOrders, search, sortBy, statusFilter]);

    const needsPaymentCount = statusCounts["to-pay"];
    const shippedCount = statusCounts.shipped;
    const hasActiveFilters =
        Boolean(search.trim()) || statusFilter !== "all";

    const callout =
        needsPaymentCount > 0 && statusFilter !== "to-pay"
            ? {
                  icon: CreditCard,
                  title: `${needsPaymentCount} ${
                      needsPaymentCount === 1 ? "order is" : "orders are"
                  } waiting for payment`,
                  body: "Complete payment so the seller can prepare your order.",
                  actionLabel: "Review payment",
                  targetFilter: "to-pay" as const,
                  tone: "accent" as const,
              }
            : shippedCount > 0 &&
                statusFilter !== "shipped" &&
                statusFilter !== "to-pay"
              ? {
                    icon: Truck,
                    title: `${shippedCount} ${
                        shippedCount === 1 ? "order is" : "orders are"
                    } on the way`,
                    body: "Mark each order delivered once it arrives.",
                    actionLabel: "Review shipped",
                    targetFilter: "shipped" as const,
                    tone: "primary" as const,
                }
              : null;

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer activity"
                    title="My Purchases"
                    description="Track orders you placed as a buyer, complete payments, and follow delivery progress."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={purchasesQuery.isFetching}
                        onClick={() => void purchasesQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                purchasesQuery.isFetching && "animate-spin",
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

                {purchasesQuery.isLoading ? (
                    <PurchasesLoadingSkeleton />
                ) : purchasesQuery.isError ? (
                    <PurchasesErrorState
                        isRetrying={purchasesQuery.isFetching}
                        onRetry={() => void purchasesQuery.refetch()}
                    />
                ) : (
                    <>
                        <section
                            aria-label="Purchase summary"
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

                        {callout && (
                            <motion.section
                                aria-label="Action needed"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.1,
                                    ease: EASE_OUT,
                                }}
                            >
                                <div
                                    className={cn(
                                        "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between",
                                        callout.tone === "accent"
                                            ? "border-accent/40 bg-accent/10"
                                            : "border-primary/25 bg-primary/5",
                                    )}
                                >
                                    <div className="flex items-start gap-3">
                                        <span
                                            className={cn(
                                                "grid size-10 shrink-0 place-items-center rounded-xl",
                                                callout.tone === "accent"
                                                    ? "bg-accent/20 text-accent-foreground"
                                                    : "bg-primary/10 text-primary",
                                            )}
                                        >
                                            <callout.icon
                                                aria-hidden="true"
                                                className="size-5"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-foreground">
                                                {callout.title}
                                            </p>
                                            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                                {callout.body}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant={
                                            callout.tone === "accent"
                                                ? "accent"
                                                : "default"
                                        }
                                        size="sm"
                                        className="h-10 shrink-0 rounded-xl"
                                        onClick={() =>
                                            setStatusFilter(
                                                callout.targetFilter,
                                            )
                                        }
                                    >
                                        {callout.actionLabel}
                                        <ArrowRight aria-hidden="true" />
                                    </Button>
                                </div>
                            </motion.section>
                        )}

                        <motion.section
                            aria-label="Filter purchases"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.12,
                                ease: EASE_OUT,
                            }}
                        >
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="space-y-4 p-4 sm:p-5">
                                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                                        <div className="relative min-w-0 flex-1">
                                            <label
                                                htmlFor="seller-purchases-search"
                                                className="sr-only"
                                            >
                                                Search purchases
                                            </label>
                                            <Search
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <Input
                                                id="seller-purchases-search"
                                                type="text"
                                                inputMode="search"
                                                autoComplete="off"
                                                value={search}
                                                onChange={(event) =>
                                                    setSearch(event.target.value)
                                                }
                                                placeholder="Search by item name or order ID"
                                                className="h-10 rounded-xl bg-background pl-9 pr-10"
                                            />
                                            {search && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear search"
                                                    onClick={() => setSearch("")}
                                                    className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
                                            <div className="relative w-full sm:w-48">
                                                <label
                                                    htmlFor="seller-purchases-sort"
                                                    className="sr-only"
                                                >
                                                    Sort purchases
                                                </label>
                                                <ArrowUpDown
                                                    aria-hidden="true"
                                                    className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                                                />
                                                <select
                                                    id="seller-purchases-sort"
                                                    value={sortBy}
                                                    onChange={(event) =>
                                                        setSortBy(
                                                            event.target
                                                                .value as PurchasesSort,
                                                        )
                                                    }
                                                    className="h-10 w-full cursor-pointer rounded-xl border border-border bg-background pl-9 pr-3 text-sm font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                                >
                                                    {SORT_OPTIONS.map(
                                                        (option) => (
                                                            <option
                                                                key={
                                                                    option.value
                                                                }
                                                                value={
                                                                    option.value
                                                                }
                                                            >
                                                                {option.label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </div>
                                            {hasActiveFilters && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-10 rounded-xl text-muted-foreground hover:text-foreground"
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
                                    </div>

                                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                                        <div
                                            role="group"
                                            aria-label="Filter purchases by status"
                                            className="hide-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 xl:mx-0 xl:flex-wrap xl:overflow-visible xl:px-0 xl:pb-0"
                                        >
                                            {FILTER_ORDER.map((filter) => {
                                                const isActive =
                                                    statusFilter === filter;
                                                const count =
                                                    statusCounts[filter];

                                                return (
                                                    <button
                                                        key={filter}
                                                        type="button"
                                                        aria-pressed={isActive}
                                                        onClick={() =>
                                                            setStatusFilter(
                                                                filter,
                                                            )
                                                        }
                                                        className={cn(
                                                            "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                                            isActive
                                                                ? "border-primary bg-primary text-primary-foreground"
                                                                : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
                                                        )}
                                                    >
                                                        {FILTER_LABELS[filter]}
                                                        <span
                                                            className={cn(
                                                                "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] leading-none font-semibold tabular-nums",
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
                                            {allOrders.length === 1
                                                ? "purchase"
                                                : "purchases"}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.section>

                        <section
                            aria-label="Purchase history"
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
                                <EmptyPurchasesState />
                            ) : (
                                <NoMatchingPurchasesState
                                    onReset={resetFilters}
                                />
                            )}
                        </section>
                    </>
                )}
            </main>
        </MotionConfig>
    );
}
