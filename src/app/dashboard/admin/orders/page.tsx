"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    Clock,
    CreditCard,
    Eye,
    MapPin,
    Package,
    Phone,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Truck,
    Undo2,
    User,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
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

type OrderStatus =
    | "pending"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";
type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";
type StatusFilter = "all" | OrderStatus;
type PaymentFilter = "all" | PaymentStatus;

interface AdminOrder {
    _id: string;
    buyerId?: string;
    sellerId?: string;
    listingId?: string;
    listingTitle?: string;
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

interface SummaryCardConfig {
    label: string;
    value: string;
    valueClassName?: string;
    hint: string;
    icon: LucideIcon;
    iconClass: string;
    active: boolean;
    onClick: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const FALLBACK_IMAGE = "/file.svg";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "refunded", label: "Refunded" },
];

const PAYMENT_FILTERS: Array<{ value: PaymentFilter; label: string }> = [
    { value: "all", label: "All payments" },
    { value: "paid", label: "Paid" },
    { value: "unpaid", label: "Unpaid" },
    { value: "failed", label: "Failed" },
    { value: "refunded", label: "Refunded" },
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

function formatCount(value: number) {
    return (Number.isFinite(value) ? value : 0).toLocaleString("en-BD");
}

function formatPrice(value: number) {
    return `${formatCount(value)} BDT`;
}

function shortId(id?: string) {
    if (!id) return "—";
    return id.length > 8 ? `#${id.slice(-8).toUpperCase()}` : id;
}

function renderOrderStatusBadge(status: OrderStatus) {
    switch (status) {
        case "delivered":
            return (
                <Badge
                    variant="outline"
                    className="gap-1 border-primary/25 bg-primary/5 capitalize text-primary"
                >
                    <CheckCircle2 aria-hidden="true" className="size-3" />
                    Delivered
                </Badge>
            );
        case "shipped":
            return (
                <Badge
                    variant="secondary"
                    className="gap-1 border border-primary/20 bg-primary/10 capitalize text-primary"
                >
                    <Truck aria-hidden="true" className="size-3" />
                    Shipped
                </Badge>
            );
        case "confirmed":
            return (
                <Badge
                    variant="secondary"
                    className="gap-1 border border-accent/30 bg-accent/15 capitalize text-accent-foreground"
                >
                    <Package aria-hidden="true" className="size-3" />
                    Confirmed
                </Badge>
            );
        case "pending":
            return (
                <Badge
                    variant="outline"
                    className="gap-1 capitalize text-muted-foreground"
                >
                    <Clock aria-hidden="true" className="size-3" />
                    Pending
                </Badge>
            );
        case "cancelled":
        case "refunded":
            return (
                <Badge variant="destructive" className="gap-1 capitalize">
                    <XCircle aria-hidden="true" className="size-3" />
                    {status}
                </Badge>
            );
        default:
            return (
                <Badge variant="outline" className="capitalize">
                    {status}
                </Badge>
            );
    }
}

function renderPaymentBadge(paymentStatus: PaymentStatus) {
    if (paymentStatus === "paid") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-primary/25 bg-primary/5 capitalize text-primary"
            >
                <CreditCard aria-hidden="true" className="size-3" />
                Paid
            </Badge>
        );
    }
    if (paymentStatus === "refunded") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-accent/40 bg-accent/10 capitalize text-accent-foreground"
            >
                <Undo2 aria-hidden="true" className="size-3" />
                Refunded
            </Badge>
        );
    }
    if (paymentStatus === "failed") {
        return (
            <Badge variant="destructive" className="gap-1 capitalize">
                <XCircle aria-hidden="true" className="size-3" />
                Failed
            </Badge>
        );
    }
    return (
        <Badge variant="outline" className="capitalize text-muted-foreground">
            Unpaid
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
    valueClassName,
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
                <span
                    title={value}
                    className={cn(
                        "mt-1 block truncate font-display font-bold tabular-nums",
                        valueClassName ?? "text-xl sm:text-2xl",
                    )}
                >
                    {value}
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

function AdminOrdersSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading orders...</span>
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
                                <Skeleton className="h-6 w-14" />
                                <Skeleton className="h-3 w-20" />
                            </div>
                            <Skeleton className="size-10 shrink-0 rounded-xl" />
                        </div>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_10rem_10rem_auto]">
                            <Skeleton className="h-10 rounded-xl sm:col-span-2 lg:col-span-1" />
                            <Skeleton className="h-10 rounded-xl" />
                            <Skeleton className="h-10 rounded-xl" />
                            <Skeleton className="h-10 rounded-xl" />
                        </div>
                        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 7 }).map((_, index) => (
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
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-5 w-16 rounded-lg" />
                                    <Skeleton className="h-5 w-16 rounded-lg" />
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

export default function AdminOrdersPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
    const [pendingRefund, setPendingRefund] = useState<AdminOrder | null>(null);

    const ordersQuery = useQuery({
        queryKey: ["admin", "orders"],
        queryFn: () => bffGet<{ orders: AdminOrder[] }>("/admin/orders"),
    });

    const refundMutation = useMutation({
        mutationFn: (orderId: string) =>
            bffPatch(`/admin/orders/${orderId}/refund`, {}),
        onSuccess: (_data, orderId) => {
            toast.success("Order refunded via Stripe.");
            setPendingRefund(null);
            setSelectedOrder((current) =>
                current && current._id === orderId
                    ? {
                          ...current,
                          status: "refunded",
                          paymentStatus: "refunded",
                          updatedAt: new Date().toISOString(),
                      }
                    : current,
            );
            void queryClient.invalidateQueries({
                queryKey: ["admin", "orders"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "payments"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allOrders = useMemo(
        () => ordersQuery.data?.orders ?? [],
        [ordersQuery.data?.orders],
    );

    const counts = useMemo(() => {
        let paidRevenue = 0;
        let paidOrders = 0;
        let pending = 0;
        let confirmed = 0;
        let shipped = 0;
        let delivered = 0;
        let cancelled = 0;
        let refunded = 0;
        for (const order of allOrders) {
            if (order.paymentStatus === "paid") {
                paidRevenue += order.amount || 0;
                paidOrders += 1;
            }
            if (order.status === "pending") pending += 1;
            if (order.status === "confirmed") confirmed += 1;
            if (order.status === "shipped") shipped += 1;
            if (order.status === "delivered") delivered += 1;
            if (order.status === "cancelled") cancelled += 1;
            if (order.status === "refunded") refunded += 1;
            else if (order.paymentStatus === "refunded") refunded += 1;
        }
        return {
            total: allOrders.length,
            paidRevenue,
            paidOrders,
            pending,
            confirmed,
            awaitingShipment: confirmed,
            shipped,
            delivered,
            cancelled,
            refunded,
        };
    }, [allOrders]);

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        pending: counts.pending,
        confirmed: counts.confirmed,
        shipped: counts.shipped,
        delivered: counts.delivered,
        cancelled: counts.cancelled,
        refunded: counts.refunded,
    };

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        const fromTime = dateFrom
            ? new Date(`${dateFrom}T00:00:00.000`).getTime()
            : null;
        const toTime = dateTo
            ? new Date(`${dateTo}T23:59:59.999`).getTime()
            : null;

        return allOrders.filter((order) => {
            if (statusFilter !== "all") {
                if (statusFilter === "refunded") {
                    if (
                        order.status !== "refunded" &&
                        order.paymentStatus !== "refunded"
                    ) {
                        return false;
                    }
                } else if (order.status !== statusFilter) {
                    return false;
                }
            }
            if (
                paymentFilter !== "all" &&
                order.paymentStatus !== paymentFilter
            ) {
                return false;
            }
            if (fromTime || toTime) {
                const created = order.createdAt
                    ? new Date(order.createdAt).getTime()
                    : 0;
                if (fromTime && created < fromTime) return false;
                if (toTime && created > toTime) return false;
            }
            if (q) {
                const hay = [
                    order._id,
                    order.listingTitle,
                    order.listingId,
                    order.buyerId,
                    order.sellerId,
                    order.shippingAddress?.name,
                    order.shippingAddress?.phone,
                    order.shippingAddress?.address,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [allOrders, search, statusFilter, paymentFilter, dateFrom, dateTo]);

    const hasActiveFilters =
        Boolean(search.trim()) ||
        statusFilter !== "all" ||
        paymentFilter !== "all" ||
        Boolean(dateFrom) ||
        Boolean(dateTo);

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
        setPaymentFilter("all");
        setDateFrom("");
        setDateTo("");
    }

    const summaryCards: Array<SummaryCardConfig & { key: string }> = [
        {
            key: "total",
            label: "Total orders",
            value: formatCount(counts.total),
            hint: "All marketplace orders",
            icon: ShoppingBag,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "all" && paymentFilter === "all",
            onClick: () => {
                setStatusFilter("all");
                setPaymentFilter("all");
            },
        },
        {
            key: "revenue",
            label: "Paid revenue",
            value: formatPrice(counts.paidRevenue),
            valueClassName: "text-base sm:text-lg",
            hint: `${formatCount(counts.paidOrders)} paid ${
                counts.paidOrders === 1 ? "order" : "orders"
            }`,
            icon: CreditCard,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: paymentFilter === "paid",
            onClick: () => {
                setStatusFilter("all");
                setPaymentFilter("paid");
            },
        },
        {
            key: "to-ship",
            label: "To ship",
            value: formatCount(counts.awaitingShipment),
            hint: "Awaiting shipment",
            icon: Package,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "confirmed",
            onClick: () => {
                setStatusFilter("confirmed");
                setPaymentFilter("all");
            },
        },
        {
            key: "delivered",
            label: "Delivered",
            value: formatCount(counts.delivered),
            hint: "Completed deliveries",
            icon: CheckCircle2,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "delivered",
            onClick: () => {
                setStatusFilter("delivered");
                setPaymentFilter("all");
            },
        },
        {
            key: "refunded",
            label: "Refunded",
            value: formatCount(counts.refunded),
            hint:
                counts.refunded > 0
                    ? "Refunded orders"
                    : "No refunded orders",
            icon: Undo2,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "refunded",
            onClick: () => {
                setStatusFilter("refunded");
                setPaymentFilter("all");
            },
        },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Manage orders"
                    description="Track order fulfillment, payment status, shipping details, and issue Stripe refunds."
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
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/transactions" />}
                    >
                        <CreditCard aria-hidden="true" />
                        View transactions
                    </Button>
                </DashboardPageHeader>

                {ordersQuery.isLoading ? (
                    <AdminOrdersSkeleton />
                ) : ordersQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load orders
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={ordersQuery.isFetching}
                                onClick={() => void ordersQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        ordersQuery.isFetching &&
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
                            aria-label="Order summary"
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
                                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_10rem_10rem_auto] lg:items-center">
                                        <div className="relative min-w-0 sm:col-span-2 lg:col-span-1">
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
                                                placeholder="Search order ID, listing, buyer, phone..."
                                                aria-label="Search orders"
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
                                            value={paymentFilter}
                                            onChange={(e) =>
                                                setPaymentFilter(
                                                    e.target
                                                        .value as PaymentFilter,
                                                )
                                            }
                                            aria-label="Filter payment status"
                                            className="h-10 w-full cursor-pointer rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                                        >
                                            {PAYMENT_FILTERS.map((item) => (
                                                <option
                                                    key={item.value}
                                                    value={item.value}
                                                >
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>

                                        <Input
                                            type="date"
                                            value={dateFrom}
                                            onChange={(e) =>
                                                setDateFrom(e.target.value)
                                            }
                                            aria-label="From date"
                                            max={dateTo || undefined}
                                            className="h-10 w-full rounded-xl"
                                        />

                                        <Input
                                            type="date"
                                            value={dateTo}
                                            onChange={(e) =>
                                                setDateTo(e.target.value)
                                            }
                                            aria-label="To date"
                                            min={dateFrom || undefined}
                                            className="h-10 w-full rounded-xl"
                                        />

                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-10 rounded-xl sm:w-auto"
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

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 xl:flex-row xl:items-center xl:justify-between">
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
                                                                          "confirmed" &&
                                                                      counts.awaitingShipment >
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
                                                    filteredOrders.length,
                                                )}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    allOrders.length,
                                                )}
                                            </span>{" "}
                                            orders
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredOrders.length === 0 ? (
                            <Reveal delay={0.28} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allOrders.length === 0
                                            ? "No orders yet"
                                            : "No matching orders"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allOrders.length === 0
                                            ? "Customer orders will appear here as they are placed."
                                            : "Try adjusting your search, status, payment, or date filters."}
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
                                        <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Orders with item, buyer,
                                                amount, fulfillment status,
                                                payment status, date, and
                                                details action.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Order
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Buyer
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Amount
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Fulfillment
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Payment
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Date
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
                                                {filteredOrders.map((order) => (
                                                    <tr
                                                        key={order._id}
                                                        onClick={() =>
                                                            setSelectedOrder(
                                                                order,
                                                            )
                                                        }
                                                        className="cursor-pointer transition-colors hover:bg-muted/30 focus-within:bg-muted/20"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img
                                                                    src={
                                                                        order.listingImage ||
                                                                        FALLBACK_IMAGE
                                                                    }
                                                                    alt=""
                                                                    loading="lazy"
                                                                    className="size-12 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                                />
                                                                <div className="min-w-0 max-w-xs">
                                                                    <p className="truncate font-semibold text-foreground">
                                                                        {order.listingTitle ||
                                                                            "Order item"}
                                                                    </p>
                                                                    <p className="font-mono text-[11px] text-muted-foreground">
                                                                        {shortId(
                                                                            order._id,
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <p className="max-w-36 truncate text-xs font-medium text-foreground">
                                                                {order
                                                                    .shippingAddress
                                                                    ?.name ||
                                                                    "—"}
                                                            </p>
                                                            <p className="truncate text-[11px] text-muted-foreground">
                                                                {order
                                                                    .shippingAddress
                                                                    ?.phone ||
                                                                    ""}
                                                            </p>
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                            {formatPrice(
                                                                order.amount,
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3">
                                                            {renderOrderStatusBadge(
                                                                order.status,
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3">
                                                            {renderPaymentBadge(
                                                                order.paymentStatus,
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <CalendarDays
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                                {formatDate(
                                                                    order.createdAt,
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
                                                                    variant="outline"
                                                                    className="h-8 rounded-lg"
                                                                    onClick={() =>
                                                                        setSelectedOrder(
                                                                            order,
                                                                        )
                                                                    }
                                                                >
                                                                    <Eye
                                                                        aria-hidden="true"
                                                                        className="size-3.5"
                                                                    />
                                                                    Details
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
                                    {filteredOrders.map((order) => (
                                        <Card
                                            key={order._id}
                                            className="rounded-2xl shadow-xs"
                                        >
                                            <CardContent className="space-y-3 p-3.5">
                                                <div className="flex items-start gap-3">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={
                                                            order.listingImage ||
                                                            FALLBACK_IMAGE
                                                        }
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-16 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="line-clamp-2 font-display text-sm font-semibold leading-snug">
                                                                {order.listingTitle ||
                                                                    "Order item"}
                                                            </p>
                                                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                                                {shortId(
                                                                    order._id,
                                                                )}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 font-display text-sm font-bold text-primary tabular-nums">
                                                            {formatPrice(
                                                                order.amount,
                                                            )}
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {renderOrderStatusBadge(
                                                                order.status,
                                                            )}
                                                            {renderPaymentBadge(
                                                                order.paymentStatus,
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5">
                                                        <User
                                                            aria-hidden="true"
                                                            className="size-3.5 shrink-0"
                                                        />
                                                        <span className="truncate">
                                                            {order
                                                                .shippingAddress
                                                                ?.name ||
                                                                "Unknown buyer"}
                                                        </span>
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        {formatDate(
                                                            order.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-9 w-full rounded-xl"
                                                    onClick={() =>
                                                        setSelectedOrder(order)
                                                    }
                                                >
                                                    <Eye
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    View order details
                                                </Button>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* Order Details Sheet */}
                <Sheet
                    open={Boolean(selectedOrder)}
                    onOpenChange={(open) => {
                        if (!open) setSelectedOrder(null);
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[32rem]"
                        >
                            {selectedOrder && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Order details
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-0.5 font-mono text-xs text-muted-foreground">
                                                {shortId(selectedOrder._id)}
                                            </DialogPrimitive.Description>
                                        </div>
                                        <SheetClose
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label="Close order drawer"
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

                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-muted/15 p-5">
                                        {/* Item summary */}
                                        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                                            <div className="flex gap-3.5">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={
                                                        selectedOrder.listingImage ||
                                                        FALLBACK_IMAGE
                                                    }
                                                    alt=""
                                                    className="size-20 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="line-clamp-2 font-display text-base leading-snug font-bold text-foreground">
                                                        {selectedOrder.listingTitle ||
                                                            "Order item"}
                                                    </p>
                                                    <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                                                        {formatPrice(
                                                            selectedOrder.amount,
                                                        )}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Placed{" "}
                                                        {formatDate(
                                                            selectedOrder.createdAt,
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Statuses */}
                                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
                                            <div className="space-y-1.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Fulfillment
                                                </p>
                                                {renderOrderStatusBadge(
                                                    selectedOrder.status,
                                                )}
                                            </div>
                                            <div className="space-y-1.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Payment
                                                </p>
                                                {renderPaymentBadge(
                                                    selectedOrder.paymentStatus,
                                                )}
                                            </div>
                                        </div>

                                        {/* Shipping details */}
                                        <div className="space-y-2">
                                            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                <MapPin
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Shipping information
                                            </h3>
                                            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm shadow-xs">
                                                <div className="flex items-start gap-2.5">
                                                    <User
                                                        aria-hidden="true"
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                            Recipient
                                                        </p>
                                                        <p className="mt-0.5 font-medium text-foreground">
                                                            {selectedOrder
                                                                .shippingAddress
                                                                ?.name || "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2.5 border-t border-border/70 pt-3">
                                                    <Phone
                                                        aria-hidden="true"
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                            Phone
                                                        </p>
                                                        <p className="mt-0.5 font-medium text-foreground">
                                                            {selectedOrder
                                                                .shippingAddress
                                                                ?.phone || "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2.5 border-t border-border/70 pt-3">
                                                    <MapPin
                                                        aria-hidden="true"
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                            Address
                                                        </p>
                                                        <p className="mt-0.5 leading-6 text-foreground">
                                                            {selectedOrder
                                                                .shippingAddress
                                                                ?.address || "—"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Timeline & IDs */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Order metadata
                                            </h3>
                                            <div className="space-y-2.5 rounded-2xl border border-border bg-card p-4 text-xs shadow-xs">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Placed
                                                    </span>
                                                    <span className="text-right font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedOrder.createdAt,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Updated
                                                    </span>
                                                    <span className="text-right font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedOrder.updatedAt,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="space-y-2.5 border-t border-border pt-2.5">
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="shrink-0 text-muted-foreground">
                                                            Order ID
                                                        </span>
                                                        <span
                                                            title={
                                                                selectedOrder._id
                                                            }
                                                            className="truncate font-mono text-foreground"
                                                        >
                                                            {
                                                                selectedOrder._id
                                                            }
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="shrink-0 text-muted-foreground">
                                                            Buyer ID
                                                        </span>
                                                        <span
                                                            title={
                                                                selectedOrder.buyerId
                                                            }
                                                            className="truncate font-mono text-foreground"
                                                        >
                                                            {selectedOrder.buyerId ||
                                                                "—"}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="shrink-0 text-muted-foreground">
                                                            Seller ID
                                                        </span>
                                                        <span
                                                            title={
                                                                selectedOrder.sellerId
                                                            }
                                                            className="truncate font-mono text-foreground"
                                                        >
                                                            {selectedOrder.sellerId ||
                                                                "—"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Sticky refund footer */}
                                    <div className="shrink-0 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                        {selectedOrder.paymentStatus ===
                                        "paid" ? (
                                            <Button
                                                variant="destructive"
                                                className="h-10 w-full rounded-xl font-semibold"
                                                disabled={
                                                    refundMutation.isPending
                                                }
                                                onClick={() =>
                                                    setPendingRefund(
                                                        selectedOrder,
                                                    )
                                                }
                                            >
                                                <Undo2
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                                Refund via Stripe
                                            </Button>
                                        ) : (
                                            <p className="text-center text-xs leading-5 text-muted-foreground">
                                                {selectedOrder.paymentStatus ===
                                                "refunded"
                                                    ? "This order has already been refunded."
                                                    : "Only paid orders can be refunded through Stripe."}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </SheetPortal>
                </Sheet>

                {/* Refund confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingRefund)}
                    onOpenChange={(open) => {
                        if (!open && !refundMutation.isPending) {
                            setPendingRefund(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingRefund && (
                                <>
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                            <Undo2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Refund this order?
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                This triggers a real Stripe
                                                refund back to the buyer and
                                                notifies them. This action
                                                cannot be undone.
                                            </DialogPrimitive.Description>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/35 p-3">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={
                                                pendingRefund.listingImage ||
                                                FALLBACK_IMAGE
                                            }
                                            alt=""
                                            className="size-11 shrink-0 rounded-lg border border-border bg-muted object-cover"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-foreground">
                                                {pendingRefund.listingTitle ||
                                                    "Order item"}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {formatPrice(
                                                    pendingRefund.amount,
                                                )}
                                                {" · "}
                                                {pendingRefund
                                                    .shippingAddress?.name ||
                                                    "Unknown buyer"}
                                            </p>
                                        </div>
                                        <div className="ml-auto hidden shrink-0 sm:block">
                                            {renderPaymentBadge(
                                                pendingRefund.paymentStatus,
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 rounded-xl"
                                            disabled={refundMutation.isPending}
                                            onClick={() =>
                                                setPendingRefund(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-10 rounded-xl"
                                            disabled={refundMutation.isPending}
                                            onClick={() =>
                                                refundMutation.mutate(
                                                    pendingRefund._id,
                                                )
                                            }
                                        >
                                            {refundMutation.isPending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Undo2
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {refundMutation.isPending
                                                ? "Refunding..."
                                                : "Confirm refund"}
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
