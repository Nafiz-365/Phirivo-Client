"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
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
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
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
        <Badge
            variant="outline"
            className="capitalize text-muted-foreground"
        >
            Unpaid
        </Badge>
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
        let awaitingShipment = 0;
        let delivered = 0;
        let refunded = 0;
        for (const order of allOrders) {
            if (order.paymentStatus === "paid") {
                paidRevenue += order.amount || 0;
            }
            if (order.status === "confirmed") awaitingShipment += 1;
            if (order.status === "delivered") delivered += 1;
            if (
                order.status === "refunded" ||
                order.paymentStatus === "refunded"
            ) {
                refunded += 1;
            }
        }
        return {
            total: allOrders.length,
            paidRevenue,
            awaitingShipment,
            delivered,
            refunded,
        };
    }, [allOrders]);

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        const fromTime = dateFrom
            ? new Date(`${dateFrom}T00:00:00.000`).getTime()
            : null;
        const toTime = dateTo
            ? new Date(`${dateTo}T23:59:59.999`).getTime()
            : null;

        return allOrders.filter((order) => {
            if (statusFilter !== "all" && order.status !== statusFilter) {
                return false;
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
                    order.buyerId,
                    order.sellerId,
                    order.shippingAddress?.name,
                    order.shippingAddress?.phone,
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

    const summaryCards = [
        {
            label: "Total orders",
            value: counts.total,
            icon: ShoppingBag,
        },
        {
            label: "Paid revenue",
            value: `${counts.paidRevenue.toLocaleString("en-BD")} BDT`,
            icon: CreditCard,
        },
        {
            label: "To ship",
            value: counts.awaitingShipment,
            icon: Package,
        },
        {
            label: "Delivered",
            value: counts.delivered,
            icon: CheckCircle2,
        },
        {
            label: "Refunded",
            value: counts.refunded,
            icon: Undo2,
        },
    ];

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
                            Manage Orders
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Track order fulfillment, payment status, shipping
                            details, and issue Stripe refunds.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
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
                </motion.div>

                {/* Summary strip */}
                <section
                    aria-label="Order summary"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <Card key={label} className="rounded-xl shadow-xs">
                            <CardContent className="flex items-center justify-between gap-2 p-3.5">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-muted-foreground">
                                        {label}
                                    </p>
                                    <p className="mt-0.5 truncate font-display text-lg font-bold tabular-nums sm:text-xl">
                                        {ordersQuery.isLoading ? "—" : value}
                                    </p>
                                </div>
                                <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:grid">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                {/* Filter toolbar */}
                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_auto_auto_auto_auto]">
                            <div className="relative">
                                <Search
                                    aria-hidden="true"
                                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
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
                                        e.target.value as PaymentFilter,
                                    )
                                }
                                aria-label="Filter payment status"
                                className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                            >
                                {PAYMENT_FILTERS.map((item) => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))}
                            </select>

                            <Input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                aria-label="From date"
                                className="h-10 rounded-xl"
                            />

                            <Input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                aria-label="To date"
                                className="h-10 rounded-xl"
                            />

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
                                            {item.value === "confirmed" &&
                                                counts.awaitingShipment > 0 && (
                                                    <span
                                                        className={cn(
                                                            "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                                            isActive
                                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                                : "bg-accent/20 text-accent-foreground",
                                                        )}
                                                    >
                                                        {counts.awaitingShipment}
                                                    </span>
                                                )}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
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

                {/* Orders list */}
                {ordersQuery.isLoading ? (
                    <div className="space-y-2.5">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-16 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : ordersQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load orders. Click Refresh to try again.
                        </CardContent>
                    </Card>
                ) : filteredOrders.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <ShoppingBag
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                No matching orders
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Try adjusting your search, status, or date
                                filters.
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
                        {/* Desktop compact table */}
                        <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            <th className="px-4 py-3">Order</th>
                                            <th className="px-4 py-3">Buyer</th>
                                            <th className="px-4 py-3">
                                                Amount
                                            </th>
                                            <th className="px-4 py-3">
                                                Fulfillment
                                            </th>
                                            <th className="px-4 py-3">
                                                Payment
                                            </th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredOrders.map((order) => (
                                            <tr
                                                key={order._id}
                                                onClick={() =>
                                                    setSelectedOrder(order)
                                                }
                                                className="cursor-pointer transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img
                                                            src={
                                                                order.listingImage ||
                                                                "/file.svg"
                                                            }
                                                            alt=""
                                                            className="size-10 shrink-0 rounded-lg border border-border bg-muted object-cover"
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
                                                        {order.shippingAddress
                                                            ?.name || "—"}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {order.shippingAddress
                                                            ?.phone || ""}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                    {order.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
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
                                                    {formatDate(
                                                        order.createdAt,
                                                    )}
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

                        {/* Mobile compact cards */}
                        <div className="grid gap-2.5 md:hidden">
                            {filteredOrders.map((order) => (
                                <Card
                                    key={order._id}
                                    className="rounded-xl shadow-xs"
                                >
                                    <CardContent className="space-y-2.5 p-3">
                                        <div className="flex items-start gap-3">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={
                                                    order.listingImage ||
                                                    "/file.svg"
                                                }
                                                alt=""
                                                className="size-12 shrink-0 rounded-lg border border-border bg-muted object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="line-clamp-1 font-display text-sm font-semibold text-foreground">
                                                        {order.listingTitle ||
                                                            "Order item"}
                                                    </p>
                                                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                                        {shortId(order._id)}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 font-display text-sm font-bold text-primary tabular-nums">
                                                    {order.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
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

                                        <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
                                            <span>
                                                {order.shippingAddress?.name ||
                                                    formatDate(order.createdAt)}
                                            </span>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 rounded-lg"
                                                onClick={() =>
                                                    setSelectedOrder(order)
                                                }
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Details
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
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
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[30rem]"
                        >
                            {selectedOrder && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Order details
                                            </DialogPrimitive.Title>
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {shortId(selectedOrder._id)}
                                            </p>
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

                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                                        {/* Item summary */}
                                        <div className="flex gap-3.5 rounded-2xl border border-border bg-card p-3.5">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={
                                                    selectedOrder.listingImage ||
                                                    "/file.svg"
                                                }
                                                alt=""
                                                className="size-20 shrink-0 rounded-xl border border-border bg-muted object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 font-display text-base font-bold text-foreground">
                                                    {selectedOrder.listingTitle ||
                                                        "Order item"}
                                                </p>
                                                <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                                                    {selectedOrder.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </p>
                                            </div>
                                        </div>

                                        {/* Statuses */}
                                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-muted/35 p-4">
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
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Shipping information
                                            </h3>
                                            <div className="space-y-2.5 rounded-2xl border border-border bg-card p-4 text-sm">
                                                <p className="flex items-center gap-2 font-medium text-foreground">
                                                    <User
                                                        aria-hidden="true"
                                                        className="size-4 shrink-0 text-primary"
                                                    />
                                                    {selectedOrder
                                                        .shippingAddress
                                                        ?.name || "—"}
                                                </p>
                                                <p className="flex items-center gap-2 text-muted-foreground">
                                                    <Phone
                                                        aria-hidden="true"
                                                        className="size-4 shrink-0 text-primary"
                                                    />
                                                    {selectedOrder
                                                        .shippingAddress
                                                        ?.phone || "—"}
                                                </p>
                                                <p className="flex items-start gap-2 text-muted-foreground">
                                                    <MapPin
                                                        aria-hidden="true"
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                    />
                                                    <span>
                                                        {selectedOrder
                                                            .shippingAddress
                                                            ?.address || "—"}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Timeline & IDs */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Order metadata
                                            </h3>
                                            <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-xs">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Placed
                                                    </span>
                                                    <span className="font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedOrder.createdAt,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Updated
                                                    </span>
                                                    <span className="font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedOrder.updatedAt,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                                                    <span className="text-muted-foreground">
                                                        Order ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedOrder._id}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Buyer ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedOrder.buyerId ||
                                                            "—"}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Seller ID
                                                    </span>
                                                    <span className="truncate font-mono text-foreground">
                                                        {selectedOrder.sellerId ||
                                                            "—"}
                                                    </span>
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
                                            <p className="text-center text-xs text-muted-foreground">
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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingRefund && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        Refund this order?
                                    </DialogPrimitive.Title>
                                    <p className="mt-1.5 text-sm font-medium text-foreground">
                                        {pendingRefund.listingTitle} ·{" "}
                                        {pendingRefund.amount.toLocaleString(
                                            "en-BD",
                                        )}{" "}
                                        BDT
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        This triggers a real Stripe refund back
                                        to the buyer and notifies them. This
                                        action cannot be undone.
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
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
                                            className="rounded-xl"
                                            disabled={refundMutation.isPending}
                                            onClick={() =>
                                                refundMutation.mutate(
                                                    pendingRefund._id,
                                                )
                                            }
                                        >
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
