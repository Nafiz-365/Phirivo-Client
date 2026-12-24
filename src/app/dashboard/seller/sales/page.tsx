"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpDown,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    Info,
    Loader2,
    MapPin,
    Package,
    Phone,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Truck,
    Undo2,
    UserRound,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt } from "@/lib/profile";
import { bffGet, bffPatch } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type OrderStatus =
    | "pending"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";

type PaymentStatus = "paid" | "unpaid" | "failed" | "refunded";

type SalesFilter =
    | "all"
    | "to-ship"
    | "shipped"
    | "delivered"
    | "awaiting-payment"
    | "closed";

type SalesSort = "newest" | "oldest" | "amount-desc" | "amount-asc";

interface Order {
    _id: string;
    listingTitle: string;
    listingImage?: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    shippingAddress?: {
        name?: string;
        phone?: string;
        address?: string;
    };
    createdAt?: string;
    updatedAt?: string;
}

interface SalesStatusMeta {
    label: string;
    icon: LucideIcon;
    badgeClass: string;
    hintClass: string;
    guidanceTitle: string;
    guidance: string;
    waitingLabel: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FILTER_ORDER: SalesFilter[] = [
    "all",
    "to-ship",
    "shipped",
    "delivered",
    "awaiting-payment",
    "closed",
];

const FILTER_LABELS: Record<SalesFilter, string> = {
    all: "All",
    "to-ship": "To ship",
    shipped: "Shipped",
    delivered: "Delivered",
    "awaiting-payment": "Awaiting payment",
    closed: "Closed",
};

const SORT_OPTIONS: Array<{ value: SalesSort; label: string }> = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "amount-desc", label: "Amount: high to low" },
    { value: "amount-asc", label: "Amount: low to high" },
];

const STATUS_META: Record<OrderStatus, SalesStatusMeta> = {
    pending: {
        label: "Awaiting payment",
        icon: Clock,
        badgeClass: "border-accent/40 bg-accent/10 text-accent-foreground",
        hintClass:
            "bg-accent/10 text-accent-foreground ring-1 ring-accent/20",
        guidanceTitle: "Waiting for payment",
        guidance:
            "The buyer has not completed payment yet. You do not need to ship this order.",
        waitingLabel: "Awaiting payment",
    },
    confirmed: {
        label: "Ready to ship",
        icon: Package,
        badgeClass: "border-primary/30 bg-primary/10 text-primary",
        hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
        guidanceTitle: "Next step: ship the item",
        guidance:
            "Payment received. Pack the item and mark it shipped once it is handed to the courier.",
        waitingLabel: "Payment pending",
    },
    shipped: {
        label: "Shipped",
        icon: Truck,
        badgeClass: "border-primary/25 bg-primary/5 text-primary",
        hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
        guidanceTitle: "In transit",
        guidance:
            "The order is on its way. The buyer will mark it delivered after it arrives.",
        waitingLabel: "Awaiting delivery",
    },
    delivered: {
        label: "Delivered",
        icon: CheckCircle2,
        badgeClass: "border-primary/20 bg-primary/5 text-primary",
        hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
        guidanceTitle: "Order complete",
        guidance:
            "The buyer confirmed delivery. This sale is complete and needs no action.",
        waitingLabel: "Completed",
    },
    cancelled: {
        label: "Cancelled",
        icon: XCircle,
        badgeClass:
            "border-destructive/25 bg-destructive/10 text-destructive",
        hintClass: "bg-muted/50 text-muted-foreground ring-1 ring-border/60",
        guidanceTitle: "Order cancelled",
        guidance:
            "This order was cancelled before payment and needs no action.",
        waitingLabel: "Cancelled",
    },
    refunded: {
        label: "Refunded",
        icon: Undo2,
        badgeClass: "border-accent/40 bg-accent/10 text-accent-foreground",
        hintClass: "bg-muted/50 text-muted-foreground ring-1 ring-border/60",
        guidanceTitle: "Order refunded",
        guidance:
            "This order was refunded. No further action is needed from you.",
        waitingLabel: "Refunded",
    },
};

const CONFIRMED_UNPAID_META: SalesStatusMeta = {
    ...STATUS_META.confirmed,
    label: "Confirmed",
    guidanceTitle: "Waiting for payment",
    guidance:
        "Payment has not been confirmed yet. Wait for payment before shipping this order.",
    waitingLabel: "Payment pending",
};

const FALLBACK_STATUS_META: SalesStatusMeta = {
    label: "Order",
    icon: ShoppingBag,
    badgeClass: "border-border bg-muted text-muted-foreground",
    hintClass: "bg-muted/50 text-muted-foreground ring-1 ring-border/60",
    guidanceTitle: "Order update",
    guidance: "Check this order again for the latest status.",
    waitingLabel: "No action needed",
};

function isReadyToShip(order: Order) {
    return order.status === "confirmed" && order.paymentStatus === "paid";
}

function isAwaitingPayment(order: Order) {
    return (
        order.status === "pending" ||
        (order.status === "confirmed" && order.paymentStatus !== "paid")
    );
}

function orderMatchesFilter(order: Order, filter: SalesFilter) {
    switch (filter) {
        case "all":
            return true;
        case "to-ship":
            return isReadyToShip(order);
        case "shipped":
            return order.status === "shipped";
        case "delivered":
            return order.status === "delivered";
        case "awaiting-payment":
            return isAwaitingPayment(order);
        case "closed":
            return order.status === "cancelled" || order.status === "refunded";
    }
}

function getOrderMeta(order: Order) {
    if (order.status === "confirmed" && order.paymentStatus !== "paid") {
        return CONFIRMED_UNPAID_META;
    }
    return STATUS_META[order.status] ?? FALLBACK_STATUS_META;
}

function orderAmount(order: Order) {
    return Number.isFinite(order.amount) ? order.amount : 0;
}

function buyerNameFor(order: Order) {
    return order.shippingAddress?.name?.trim() || "Buyer";
}

function buyerPhoneFor(order: Order) {
    return order.shippingAddress?.phone?.trim() || "";
}

function buyerAddressFor(order: Order) {
    return order.shippingAddress?.address?.trim() || "";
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

function OrderCard({
    order,
    index,
    isShipping,
    shippingDisabled,
    highlighted = false,
    onShip,
}: {
    order: Order;
    index: number;
    isShipping: boolean;
    shippingDisabled: boolean;
    highlighted?: boolean;
    onShip: (order: Order) => void;
}) {
    const meta = getOrderMeta(order);
    const StatusIcon = meta.icon;
    const canShip = isReadyToShip(order);
    const title = order.listingTitle?.trim() || "Marketplace order";
    const amount = orderAmount(order);
    const buyerName = buyerNameFor(order);
    const buyerPhone = buyerPhoneFor(order);
    const buyerAddress = buyerAddressFor(order);
    const phoneHref = buyerPhone.replace(/[^\d+]/g, "");
    const duplicateRefundBadge =
        order.status === "refunded" && order.paymentStatus === "refunded";
    const titleId = `sale-title-${order._id}`;

    return (
        <motion.article
            id={`sale-${order._id}`}
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.3,
                delay: Math.min(index, 5) * 0.03,
                ease: EASE_OUT,
            }}
            className="min-w-0 scroll-mt-24"
        >
            <Card
                className={cn(
                    "rounded-2xl shadow-xs transition-shadow duration-200 hover:shadow-md sm:py-5",
                    highlighted &&
                        "ring-2 ring-primary ring-offset-2 ring-offset-background shadow-md",
                )}
            >
                <CardContent className="sm:px-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start">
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
                                    {title}
                                </h2>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <OrderStatusBadge order={order} />
                                    {!duplicateRefundBadge && (
                                        <PaymentStatusBadge
                                            status={order.paymentStatus}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-2.5 border-t border-border/70 pt-4 md:w-44 md:border-t-0 md:pt-0">
                            <div className="flex items-center justify-between gap-3 md:justify-end">
                                <span className="text-xs font-medium text-muted-foreground md:hidden">
                                    Order amount
                                </span>
                                <p
                                    title={formatBdt(amount)}
                                    className="font-display text-lg font-bold tabular-nums text-primary sm:text-xl"
                                >
                                    {formatBdt(amount)}
                                </p>
                            </div>

                            {canShip ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    className="h-10 w-full rounded-xl"
                                    disabled={shippingDisabled}
                                    aria-label={`Mark ${title} as shipped`}
                                    onClick={() => onShip(order)}
                                >
                                    {isShipping ? (
                                        <Loader2
                                            aria-hidden="true"
                                            className="size-4 animate-spin"
                                        />
                                    ) : (
                                        <Truck
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    )}
                                    {isShipping
                                        ? "Updating..."
                                        : "Mark shipped"}
                                </Button>
                            ) : (
                                <div className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-muted/60 px-3 text-xs font-medium text-muted-foreground">
                                    <Clock
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    {meta.waitingLabel}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 grid gap-3 border-t border-border/70 pt-4 md:grid-cols-2">
                        <div className="min-w-0 rounded-xl bg-muted/40 p-3.5 ring-1 ring-border/60">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                Deliver to
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                    <UserRound
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-muted-foreground"
                                    />
                                    {buyerName}
                                </span>
                                {buyerPhone && phoneHref ? (
                                    <a
                                        href={`tel:${phoneHref}`}
                                        aria-label={`Call ${buyerName} at ${buyerPhone}`}
                                        className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        <Phone
                                            aria-hidden="true"
                                            className="size-3.5 shrink-0"
                                        />
                                        {buyerPhone}
                                    </a>
                                ) : buyerPhone ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                                        <Phone
                                            aria-hidden="true"
                                            className="size-3.5 shrink-0 text-muted-foreground"
                                        />
                                        {buyerPhone}
                                    </span>
                                ) : (
                                    <span className="text-xs text-muted-foreground">
                                        Phone not provided
                                    </span>
                                )}
                            </div>
                            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
                                <MapPin
                                    aria-hidden="true"
                                    className="mt-0.5 size-3.5 shrink-0"
                                />
                                <span className="wrap-break-word">
                                    {buyerAddress ||
                                        "Shipping address not provided."}
                                </span>
                            </p>
                        </div>

                        <div
                            className={cn(
                                "flex min-w-0 items-start gap-2.5 rounded-xl p-3.5",
                                meta.hintClass,
                            )}
                        >
                            <StatusIcon
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0"
                            />
                            <div className="min-w-0">
                                <p className="text-xs font-semibold">
                                    {meta.guidanceTitle}
                                </p>
                                <p className="mt-0.5 text-xs leading-5">
                                    {meta.guidance}
                                </p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.article>
    );
}

function ShipConfirmationDialog({
    order,
    open,
    isPending,
    onOpenChange,
    onConfirm,
}: {
    order: Order | null;
    open: boolean;
    isPending: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}) {
    const title = order?.listingTitle?.trim() || "this order";

    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                    {order && (
                        <>
                            <div className="flex items-start gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                    <Truck
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <div className="min-w-0">
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        Mark this order as shipped?
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                        Confirm that{" "}
                                        <span className="font-medium text-foreground">
                                            {title}
                                        </span>{" "}
                                        has been handed to the courier. The
                                        buyer will then be able to mark it
                                        delivered.
                                    </DialogPrimitive.Description>
                                </div>
                            </div>

                            <div className="mt-4 rounded-xl bg-muted/50 p-3.5 ring-1 ring-border/60">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                    Shipping to
                                </p>
                                <p className="mt-1.5 text-sm font-semibold text-foreground">
                                    {buyerNameFor(order)}
                                </p>
                                {buyerPhoneFor(order) && (
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {buyerPhoneFor(order)}
                                    </p>
                                )}
                                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                                    {buyerAddressFor(order) ||
                                        "Shipping address not provided."}
                                </p>
                            </div>

                            <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                                <Info
                                    aria-hidden="true"
                                    className="mt-0.5 size-3.5 shrink-0"
                                />
                                This update cannot be undone from your
                                dashboard. Double-check the order before
                                confirming.
                            </p>

                            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-10 rounded-xl"
                                    disabled={isPending}
                                    onClick={() => onOpenChange(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    className="h-10 rounded-xl"
                                    disabled={isPending}
                                    onClick={onConfirm}
                                >
                                    {isPending ? (
                                        <Loader2
                                            aria-hidden="true"
                                            className="size-4 animate-spin"
                                        />
                                    ) : (
                                        <Truck
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    )}
                                    {isPending
                                        ? "Confirming..."
                                        : "Confirm shipped"}
                                </Button>
                            </div>
                        </>
                    )}
                </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}

function SalesLoadingSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading your sales...</span>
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
                                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                                    <div className="flex min-w-0 flex-1 gap-4">
                                        <Skeleton className="size-20 shrink-0 rounded-xl sm:size-24" />
                                        <div className="min-w-0 flex-1 space-y-2.5 py-1">
                                            <Skeleton className="h-3 w-32" />
                                            <Skeleton className="h-5 w-3/4" />
                                            <Skeleton className="h-6 w-40 rounded-full" />
                                        </div>
                                    </div>
                                    <div className="space-y-2.5 md:w-44">
                                        <Skeleton className="h-6 w-28 md:ml-auto" />
                                        <Skeleton className="h-10 w-full rounded-xl" />
                                    </div>
                                </div>
                                <div className="mt-4 grid gap-3 border-t border-border/70 pt-4 md:grid-cols-2">
                                    <Skeleton className="h-24 w-full rounded-xl" />
                                    <Skeleton className="h-24 w-full rounded-xl" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SalesErrorState({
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
                    Could not load your sales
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

function EmptySalesState() {
    return (
        <Card className="rounded-2xl border-dashed shadow-xs">
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
                <span className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <ShoppingBag aria-hidden="true" className="size-7" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">
                    No sales yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
                    When a buyer pays for one of your listings, the order and
                    shipping details will appear here.
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <Button
                        nativeButton={false}
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <Package aria-hidden="true" />
                        View my listings
                    </Button>
                    <Button
                        nativeButton={false}
                        variant="outline"
                        className="h-10 rounded-xl"
                        render={
                            <Link href="/dashboard/seller/listings/create" />
                        }
                    >
                        Create listing
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function NoMatchingSalesState({ onReset }: { onReset: () => void }) {
    return (
        <Card className="rounded-2xl border-dashed shadow-xs">
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
                <span className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                    <Search aria-hidden="true" className="size-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    No matching sales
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

function SellerSalesPageContent() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const deepLinkOrderId = searchParams.get("order");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<SalesFilter>("all");
    const [sortBy, setSortBy] = useState<SalesSort>("newest");
    const [shipTarget, setShipTarget] = useState<Order | null>(null);
    const [seenDeepLinkOrderId, setSeenDeepLinkOrderId] = useState<
        string | null
    >(null);
    const deepLinkHandledRef = useRef<string | null>(null);

    if (deepLinkOrderId !== seenDeepLinkOrderId) {
        setSeenDeepLinkOrderId(deepLinkOrderId);
        if (deepLinkOrderId) {
            setSearch("");
            setStatusFilter("all");
        }
    }

    const salesQuery = useQuery({
        queryKey: ["orders", "sales"],
        queryFn: () => bffGet<{ orders: Order[] }>("/orders/sales"),
    });

    const shipMutation = useMutation({
        mutationFn: (id: string) =>
            bffPatch<{ order: Order }>(`/orders/${id}/status`, {
                status: "shipped",
            }),
        onSuccess: (_data, id) => {
            toast.success("Order marked as shipped.");
            queryClient.setQueryData<{ orders: Order[] }>(
                ["orders", "sales"],
                (current) => {
                    if (!current) return current;
                    return {
                        orders: current.orders.map((order) =>
                            order._id === id
                                ? {
                                      ...order,
                                      status: "shipped",
                                      updatedAt: new Date().toISOString(),
                                  }
                                : order,
                        ),
                    };
                },
            );
            setShipTarget(null);
            void queryClient.invalidateQueries({ queryKey: ["orders"] });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "seller", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allOrders = useMemo(
        () => salesQuery.data?.orders ?? [],
        [salesQuery.data?.orders],
    );

    const deepLinkOrder = useMemo(
        () =>
            deepLinkOrderId
                ? (allOrders.find(
                      (order) => order._id === deepLinkOrderId,
                  ) ?? null)
                : null,
        [allOrders, deepLinkOrderId],
    );

    const statusCounts = useMemo(() => {
        const counts: Record<SalesFilter, number> = {
            all: allOrders.length,
            "to-ship": 0,
            shipped: 0,
            delivered: 0,
            "awaiting-payment": 0,
            closed: 0,
        };

        for (const order of allOrders) {
            if (isReadyToShip(order)) counts["to-ship"] += 1;
            if (order.status === "shipped") counts.shipped += 1;
            if (order.status === "delivered") counts.delivered += 1;
            if (isAwaitingPayment(order)) counts["awaiting-payment"] += 1;
            if (order.status === "cancelled" || order.status === "refunded") {
                counts.closed += 1;
            }
        }

        return counts;
    }, [allOrders]);

    const summaryCards = useMemo(() => {
        let paidRevenue = 0;
        let toShip = 0;
        let inTransit = 0;

        for (const order of allOrders) {
            if (order.paymentStatus === "paid") {
                paidRevenue += orderAmount(order);
            }
            if (isReadyToShip(order)) toShip += 1;
            if (order.status === "shipped") inTransit += 1;
        }

        return [
            {
                label: "Total orders",
                value: allOrders.length,
                icon: ShoppingBag,
                highlight: false,
            },
            {
                label: "Ready to ship",
                value: toShip,
                icon: Package,
                highlight: toShip > 0,
            },
            {
                label: "In transit",
                value: inTransit,
                icon: Truck,
                highlight: false,
            },
            {
                label: "Paid revenue",
                value: formatBdt(paidRevenue),
                icon: DollarSign,
                highlight: false,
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
                order.shippingAddress?.name,
                order.shippingAddress?.phone,
                order.shippingAddress?.address,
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

    const toShipCount = statusCounts["to-ship"];
    const hasActiveFilters =
        Boolean(search.trim()) || statusFilter !== "all";

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    const clearDeepLinkParam = useCallback(() => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("order");
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, {
            scroll: false,
        });
    }, [pathname, router, searchParams]);

    useEffect(() => {
        if (!deepLinkOrderId) {
            deepLinkHandledRef.current = null;
            return;
        }
        if (salesQuery.isLoading) return;
        if (!deepLinkOrder) {
            if (deepLinkHandledRef.current !== deepLinkOrderId) {
                deepLinkHandledRef.current = deepLinkOrderId;
                toast.error("That order could not be found.");
                clearDeepLinkParam();
            }
            return;
        }
        const frame = window.requestAnimationFrame(() => {
            document
                .getElementById(`sale-${deepLinkOrderId}`)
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
        deepLinkOrder,
        deepLinkOrderId,
        salesQuery.isLoading,
    ]);

    function openShipDialog(order: Order) {
        setShipTarget(order);
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller activity"
                    title="My Sales"
                    description="Track paid orders, prepare shipments, and keep buyers updated from purchase to delivery."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={salesQuery.isFetching}
                        onClick={() => void salesQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                salesQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <Package aria-hidden="true" />
                        My listings
                    </Button>
                </DashboardPageHeader>

                {salesQuery.isLoading ? (
                    <SalesLoadingSkeleton />
                ) : salesQuery.isError ? (
                    <SalesErrorState
                        isRetrying={salesQuery.isFetching}
                        onRetry={() => void salesQuery.refetch()}
                    />
                ) : (
                    <>
                        <section
                            aria-label="Sales summary"
                            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                        >
                            {summaryCards.map(
                                (
                                    { label, value, icon: Icon, highlight },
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
                                        <Card
                                            size="sm"
                                            className={cn(
                                                "h-full rounded-2xl shadow-xs",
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
                                                </div>
                                                <span
                                                    className={cn(
                                                        "grid size-10 shrink-0 place-items-center rounded-xl",
                                                        highlight
                                                            ? "bg-accent/20 text-accent-foreground"
                                                            : "bg-primary/10 text-primary",
                                                    )}
                                                >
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

                        {toShipCount > 0 &&
                            statusFilter !== "to-ship" && (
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
                                    <div className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-start gap-3">
                                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/20 text-accent-foreground">
                                                <Truck
                                                    aria-hidden="true"
                                                    className="size-5"
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-foreground">
                                                    {toShipCount}{" "}
                                                    {toShipCount === 1
                                                        ? "paid order is"
                                                        : "paid orders are"}{" "}
                                                    ready to ship
                                                </p>
                                                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                                    Pack and mark each order
                                                    shipped so buyers know it is
                                                    on the way.
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="accent"
                                            size="sm"
                                            className="h-10 shrink-0 rounded-xl"
                                            onClick={() =>
                                                setStatusFilter("to-ship")
                                            }
                                        >
                                            Review to ship
                                            <ArrowRight aria-hidden="true" />
                                        </Button>
                                    </div>
                                </motion.section>
                            )}

                        <motion.section
                            aria-label="Filter sales"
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
                                                htmlFor="seller-sales-search"
                                                className="sr-only"
                                            >
                                                Search sales
                                            </label>
                                            <Search
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <Input
                                                id="seller-sales-search"
                                                type="text"
                                                inputMode="search"
                                                autoComplete="off"
                                                value={search}
                                                onChange={(event) =>
                                                    setSearch(event.target.value)
                                                }
                                                placeholder="Search item, buyer, phone, or order ID"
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
                                                    htmlFor="seller-sales-sort"
                                                    className="sr-only"
                                                >
                                                    Sort sales
                                                </label>
                                                <ArrowUpDown
                                                    aria-hidden="true"
                                                    className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                                                />
                                                <select
                                                    id="seller-sales-sort"
                                                    value={sortBy}
                                                    onChange={(event) =>
                                                        setSortBy(
                                                            event.target
                                                                .value as SalesSort,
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
                                            aria-label="Filter sales by status"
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
                                                ? "order"
                                                : "orders"}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.section>

                        <section
                            aria-label="Sales orders"
                            className="space-y-3"
                        >
                            {filteredOrders.length > 0 ? (
                                filteredOrders.map((order, index) => (
                                    <OrderCard
                                        key={order._id}
                                        order={order}
                                        index={index}
                                        isShipping={
                                            shipMutation.isPending &&
                                            shipMutation.variables === order._id
                                        }
                                        shippingDisabled={
                                            shipMutation.isPending
                                        }
                                        highlighted={
                                            deepLinkOrder?._id === order._id
                                        }
                                        onShip={openShipDialog}
                                    />
                                ))
                            ) : allOrders.length === 0 ? (
                                <EmptySalesState />
                            ) : (
                                <NoMatchingSalesState
                                    onReset={resetFilters}
                                />
                            )}
                        </section>
                    </>
                )}

                <ShipConfirmationDialog
                    order={shipTarget}
                    open={Boolean(shipTarget)}
                    isPending={shipMutation.isPending}
                    onOpenChange={(open) => {
                        if (!open && !shipMutation.isPending) {
                            setShipTarget(null);
                        }
                    }}
                    onConfirm={() => {
                        if (!shipTarget || shipMutation.isPending) return;
                        shipMutation.mutate(shipTarget._id);
                    }}
                />
            </main>
        </MotionConfig>
    );
}

export default function SellerSalesPage() {
    return (
        <Suspense fallback={null}>
            <SellerSalesPageContent />
        </Suspense>
    );
}
