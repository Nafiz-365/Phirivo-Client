"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Eye,
    Receipt,
    RefreshCw,
    RotateCcw,
    Search,
    ShoppingBag,
    Undo2,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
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
import { bffGet } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
type StatusFilter = "all" | PaymentStatus;

interface AdminPayment {
    _id: string;
    orderId?: string;
    transactionId?: string;
    amount: number;
    method?: string;
    status: PaymentStatus;
    gatewayResponse?: {
        currency?: string;
        payment_intent?: string;
        payment_status?: string;
        customer_email?: string;
        customer_details?: {
            email?: string;
            name?: string;
        };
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

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "paid", label: "Paid" },
    { value: "pending", label: "Pending" },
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

function shortId(id?: string, prefix = "") {
    if (!id) return "—";
    return id.length > 14 ? `${prefix}${id.slice(0, 6)}…${id.slice(-6)}` : id;
}

function renderStatusBadge(status: PaymentStatus) {
    switch (status) {
        case "paid":
            return (
                <Badge
                    variant="outline"
                    className="gap-1 border-primary/25 bg-primary/5 capitalize text-primary"
                >
                    <CheckCircle2 aria-hidden="true" className="size-3" />
                    Paid
                </Badge>
            );
        case "pending":
            return (
                <Badge
                    variant="secondary"
                    className="gap-1 border border-accent/30 bg-accent/15 capitalize text-accent-foreground"
                >
                    <Clock aria-hidden="true" className="size-3" />
                    Pending
                </Badge>
            );
        case "refunded":
            return (
                <Badge
                    variant="outline"
                    className="gap-1 border-accent/40 bg-accent/10 capitalize text-accent-foreground"
                >
                    <Undo2 aria-hidden="true" className="size-3" />
                    Refunded
                </Badge>
            );
        case "failed":
            return (
                <Badge variant="destructive" className="gap-1 capitalize">
                    <XCircle aria-hidden="true" className="size-3" />
                    Failed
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

function AdminTransactionsSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading transactions...</span>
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
                        <Skeleton className="h-10 w-full rounded-xl" />
                        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 5 }).map((_, index) => (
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
                                    <Skeleton className="size-10 shrink-0 rounded-xl" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-40" />
                                        <Skeleton className="h-3 w-48" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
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

export default function AdminTransactionsPage() {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selectedPayment, setSelectedPayment] =
        useState<AdminPayment | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const paymentsQuery = useQuery({
        queryKey: ["admin", "payments"],
        queryFn: () => bffGet<{ payments: AdminPayment[] }>("/admin/payments"),
    });

    const allPayments = useMemo(
        () => paymentsQuery.data?.payments ?? [],
        [paymentsQuery.data?.payments],
    );

    const counts = useMemo(() => {
        let paidVolume = 0;
        let paidCount = 0;
        let pending = 0;
        let refunded = 0;
        let failed = 0;
        for (const p of allPayments) {
            if (p.status === "paid") {
                paidVolume += p.amount || 0;
                paidCount += 1;
            }
            if (p.status === "pending") pending += 1;
            if (p.status === "refunded") refunded += 1;
            if (p.status === "failed") failed += 1;
        }
        return {
            total: allPayments.length,
            paidVolume,
            paidCount,
            pending,
            refunded,
            failed,
        };
    }, [allPayments]);

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        paid: counts.paidCount,
        pending: counts.pending,
        failed: counts.failed,
        refunded: counts.refunded,
    };

    const filteredPayments = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allPayments.filter((p) => {
            if (statusFilter !== "all" && p.status !== statusFilter) {
                return false;
            }
            if (q) {
                const hay = [
                    p.transactionId,
                    p.orderId,
                    p.method,
                    p.gatewayResponse?.customer_email,
                    p.gatewayResponse?.customer_details?.email,
                    p.gatewayResponse?.customer_details?.name,
                    p.gatewayResponse?.payment_intent,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [allPayments, search, statusFilter]);

    const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all";

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    function openReceipt(payment: AdminPayment) {
        setCopiedKey(null);
        setSelectedPayment(payment);
    }

    async function copyValue(key: string, value?: string) {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            window.setTimeout(
                () =>
                    setCopiedKey((current) =>
                        current === key ? null : current,
                    ),
                1600,
            );
        } catch {
            // Clipboard unavailable
        }
    }

    const summaryCards: Array<SummaryCardConfig & { key: StatusFilter }> = [
        {
            key: "all",
            label: "Total txns",
            value: formatCount(counts.total),
            hint: "All payment attempts",
            icon: Receipt,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
        },
        {
            key: "paid",
            label: "Paid volume",
            value: formatPrice(counts.paidVolume),
            valueClassName: "text-base sm:text-lg",
            hint: `${formatCount(counts.paidCount)} paid ${
                counts.paidCount === 1 ? "transaction" : "transactions"
            }`,
            icon: CreditCard,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "paid",
            onClick: () => setStatusFilter("paid"),
        },
        {
            key: "pending",
            label: "Pending",
            value: formatCount(counts.pending),
            hint:
                counts.pending > 0
                    ? "Awaiting confirmation"
                    : "No pending payments",
            icon: Clock,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "pending",
            onClick: () => setStatusFilter("pending"),
        },
        {
            key: "failed",
            label: "Failed",
            value: formatCount(counts.failed),
            hint:
                counts.failed > 0
                    ? "Unsuccessful attempts"
                    : "No failed payments",
            icon: XCircle,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "failed",
            onClick: () => setStatusFilter("failed"),
        },
        {
            key: "refunded",
            label: "Refunded",
            value: formatCount(counts.refunded),
            hint:
                counts.refunded > 0
                    ? "Returned to buyers"
                    : "No refunded payments",
            icon: Undo2,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "refunded",
            onClick: () => setStatusFilter("refunded"),
        },
    ];

    const customerEmail =
        selectedPayment?.gatewayResponse?.customer_details?.email ||
        selectedPayment?.gatewayResponse?.customer_email;
    const customerName =
        selectedPayment?.gatewayResponse?.customer_details?.name;
    const paymentIntent = selectedPayment?.gatewayResponse?.payment_intent;
    const currency =
        selectedPayment?.gatewayResponse?.currency?.toUpperCase() || "BDT";

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Transactions"
                    description="Audit Stripe payment attempts, settled revenue, and refund records."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={paymentsQuery.isFetching}
                        onClick={() => void paymentsQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                paymentsQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/orders" />}
                    >
                        <ShoppingBag aria-hidden="true" />
                        View orders
                    </Button>
                </DashboardPageHeader>

                {paymentsQuery.isLoading ? (
                    <AdminTransactionsSkeleton />
                ) : paymentsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load transactions
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={paymentsQuery.isFetching}
                                onClick={() => void paymentsQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        paymentsQuery.isFetching &&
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
                            aria-label="Transaction summary"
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
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                                                placeholder="Search transaction ID, order ID, customer, or email..."
                                                aria-label="Search transactions"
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
                                                                          "failed" &&
                                                                      counts.failed >
                                                                          0
                                                                      ? "bg-destructive/15 text-destructive"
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
                                                    filteredPayments.length,
                                                )}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    allPayments.length,
                                                )}
                                            </span>{" "}
                                            transactions
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredPayments.length === 0 ? (
                            <Reveal delay={0.28} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <CreditCard
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allPayments.length === 0
                                            ? "No transactions yet"
                                            : "No matching transactions"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allPayments.length === 0
                                            ? "Payment records will appear here as buyers check out."
                                            : "Try adjusting your search or status filter."}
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
                                        <table className="w-full min-w-[54rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Payment transactions with
                                                order, method, amount, status,
                                                date, and receipt action.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Transaction
                                                    </th>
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
                                                        Method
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
                                                        Status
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
                                                {filteredPayments.map(
                                                    (payment) => {
                                                        const email =
                                                            payment
                                                                .gatewayResponse
                                                                ?.customer_details
                                                                ?.email ||
                                                            payment
                                                                .gatewayResponse
                                                                ?.customer_email;
                                                        const customer =
                                                            payment
                                                                .gatewayResponse
                                                                ?.customer_details
                                                                ?.name;
                                                        return (
                                                            <tr
                                                                key={
                                                                    payment._id
                                                                }
                                                                onClick={() =>
                                                                    openReceipt(
                                                                        payment,
                                                                    )
                                                                }
                                                                className="cursor-pointer transition-colors hover:bg-muted/30 focus-within:bg-muted/20"
                                                            >
                                                                <td className="px-4 py-3">
                                                                    <div className="flex min-w-0 items-center gap-3">
                                                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-primary/5 text-primary">
                                                                            <CreditCard
                                                                                aria-hidden="true"
                                                                                className="size-4"
                                                                            />
                                                                        </span>
                                                                        <div className="min-w-0 max-w-56">
                                                                            <p className="truncate font-mono text-xs font-semibold text-foreground">
                                                                                {shortId(
                                                                                    payment.transactionId,
                                                                                )}
                                                                            </p>
                                                                            <p className="truncate text-[11px] text-muted-foreground">
                                                                                {customer ||
                                                                                    email ||
                                                                                    "—"}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                                                                    {shortId(
                                                                        payment.orderId,
                                                                        "#",
                                                                    )}
                                                                </td>
                                                                <td className="whitespace-nowrap px-4 py-3 text-xs font-medium capitalize text-foreground">
                                                                    {payment.method ||
                                                                        "stripe"}
                                                                </td>
                                                                <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                                    {formatPrice(
                                                                        payment.amount,
                                                                    )}
                                                                </td>
                                                                <td className="whitespace-nowrap px-4 py-3">
                                                                    {renderStatusBadge(
                                                                        payment.status,
                                                                    )}
                                                                </td>
                                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                                    <span className="inline-flex items-center gap-1.5">
                                                                        <CalendarDays
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                        {formatDate(
                                                                            payment.createdAt,
                                                                        )}
                                                                    </span>
                                                                </td>
                                                                <td
                                                                    className="px-4 py-3"
                                                                    onClick={(
                                                                        event,
                                                                    ) =>
                                                                        event.stopPropagation()
                                                                    }
                                                                >
                                                                    <div className="flex justify-end">
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            className="h-8 rounded-lg"
                                                                            onClick={() =>
                                                                                openReceipt(
                                                                                    payment,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Eye
                                                                                aria-hidden="true"
                                                                                className="size-3.5"
                                                                            />
                                                                            Receipt
                                                                        </Button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        );
                                                    },
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>

                                {/* Mobile cards */}
                                <div className="grid gap-3 md:hidden">
                                    {filteredPayments.map((payment) => {
                                        const email =
                                            payment.gatewayResponse
                                                ?.customer_details?.email ||
                                            payment.gatewayResponse
                                                ?.customer_email;
                                        const customer =
                                            payment.gatewayResponse
                                                ?.customer_details?.name;
                                        return (
                                            <Card
                                                key={payment._id}
                                                className="rounded-2xl shadow-xs"
                                            >
                                                <CardContent className="space-y-3 p-3.5">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex min-w-0 items-start gap-3">
                                                            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-primary/5 text-primary">
                                                                <CreditCard
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </span>
                                                            <div className="min-w-0">
                                                                <p className="truncate font-mono text-xs font-semibold text-foreground">
                                                                    {shortId(
                                                                        payment.transactionId,
                                                                    )}
                                                                </p>
                                                                <p className="mt-1 font-display text-base font-bold text-primary tabular-nums">
                                                                    {formatPrice(
                                                                        payment.amount,
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="shrink-0">
                                                            {renderStatusBadge(
                                                                payment.status,
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="truncate">
                                                                {customer ||
                                                                    email ||
                                                                    "No customer info"}
                                                            </span>
                                                            <span className="shrink-0 font-mono">
                                                                {shortId(
                                                                    payment.orderId,
                                                                    "#",
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="capitalize">
                                                                {payment.method ||
                                                                    "stripe"}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                                                <CalendarDays
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                                {formatDate(
                                                                    payment.createdAt,
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-9 w-full rounded-xl"
                                                        onClick={() =>
                                                            openReceipt(payment)
                                                        }
                                                    >
                                                        <Eye
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        View receipt
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* Receipt Sheet */}
                <Sheet
                    open={Boolean(selectedPayment)}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedPayment(null);
                            setCopiedKey(null);
                        }
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[30rem]"
                        >
                            {selectedPayment && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Payment receipt
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                                                Transaction metadata from
                                                Stripe
                                            </DialogPrimitive.Description>
                                        </div>
                                        <SheetClose
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label="Close receipt drawer"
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
                                        {/* Hero amount block */}
                                        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                        Amount ({currency})
                                                    </p>
                                                    <p className="mt-1 font-display text-3xl font-bold text-primary tabular-nums">
                                                        {formatPrice(
                                                            selectedPayment.amount,
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="shrink-0">
                                                    {renderStatusBadge(
                                                        selectedPayment.status,
                                                    )}
                                                </div>
                                            </div>
                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5 capitalize">
                                                    <CreditCard
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    {selectedPayment.method ||
                                                        "stripe"}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <CalendarDays
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    {formatDateTime(
                                                        selectedPayment.createdAt,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Identifiers */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Identifiers
                                            </h3>
                                            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-xs shadow-xs">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-muted-foreground">
                                                            Transaction ID
                                                        </p>
                                                        <p className="mt-0.5 truncate font-mono font-medium text-foreground">
                                                            {selectedPayment.transactionId ||
                                                                "—"}
                                                        </p>
                                                    </div>
                                                    {selectedPayment.transactionId && (
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            title={
                                                                copiedKey ===
                                                                "txn"
                                                                    ? "Copied"
                                                                    : "Copy"
                                                            }
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label={
                                                                copiedKey ===
                                                                "txn"
                                                                    ? "Copied transaction ID"
                                                                    : "Copy transaction ID"
                                                            }
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "txn",
                                                                    selectedPayment.transactionId,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "txn" ? (
                                                                <Check
                                                                    aria-hidden="true"
                                                                    className="size-3.5 text-primary"
                                                                />
                                                            ) : (
                                                                <Copy
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                            )}
                                                        </Button>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                                                    <div className="min-w-0">
                                                        <p className="text-muted-foreground">
                                                            Order ID
                                                        </p>
                                                        <p className="mt-0.5 truncate font-mono font-medium text-foreground">
                                                            {selectedPayment.orderId ||
                                                                "—"}
                                                        </p>
                                                    </div>
                                                    {selectedPayment.orderId && (
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            title={
                                                                copiedKey ===
                                                                "order"
                                                                    ? "Copied"
                                                                    : "Copy"
                                                            }
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label={
                                                                copiedKey ===
                                                                "order"
                                                                    ? "Copied order ID"
                                                                    : "Copy order ID"
                                                            }
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "order",
                                                                    selectedPayment.orderId,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "order" ? (
                                                                <Check
                                                                    aria-hidden="true"
                                                                    className="size-3.5 text-primary"
                                                                />
                                                            ) : (
                                                                <Copy
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                            )}
                                                        </Button>
                                                    )}
                                                </div>

                                                {paymentIntent && (
                                                    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                                                        <div className="min-w-0">
                                                            <p className="text-muted-foreground">
                                                                Stripe Payment
                                                                Intent
                                                            </p>
                                                            <p className="mt-0.5 truncate font-mono font-medium text-foreground">
                                                                {
                                                                    paymentIntent
                                                                }
                                                            </p>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            title={
                                                                copiedKey ===
                                                                "pi"
                                                                    ? "Copied"
                                                                    : "Copy"
                                                            }
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label={
                                                                copiedKey ===
                                                                "pi"
                                                                    ? "Copied payment intent ID"
                                                                    : "Copy payment intent ID"
                                                            }
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "pi",
                                                                    paymentIntent,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "pi" ? (
                                                                <Check
                                                                    aria-hidden="true"
                                                                    className="size-3.5 text-primary"
                                                                />
                                                            ) : (
                                                                <Copy
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                            )}
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Gateway summary */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Gateway summary
                                            </h3>
                                            <div className="space-y-2.5 rounded-2xl border border-border bg-card p-4 text-xs shadow-xs">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Method
                                                    </span>
                                                    <span className="font-medium capitalize text-foreground">
                                                        {selectedPayment.method ||
                                                            "stripe"}
                                                    </span>
                                                </div>
                                                {selectedPayment.gatewayResponse
                                                    ?.payment_status && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="text-muted-foreground">
                                                            Gateway status
                                                        </span>
                                                        <span className="font-medium capitalize text-foreground">
                                                            {
                                                                selectedPayment
                                                                    .gatewayResponse
                                                                    .payment_status
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                                {customerName && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="shrink-0 text-muted-foreground">
                                                            Customer name
                                                        </span>
                                                        <span className="truncate font-medium text-foreground">
                                                            {customerName}
                                                        </span>
                                                    </div>
                                                )}
                                                {customerEmail && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="shrink-0 text-muted-foreground">
                                                            Customer email
                                                        </span>
                                                        <span className="truncate font-medium text-foreground">
                                                            {customerEmail}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-2.5">
                                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Recorded
                                                    </span>
                                                    <span className="text-right font-medium text-foreground">
                                                        {formatDateTime(
                                                            selectedPayment.createdAt,
                                                        )}
                                                    </span>
                                                </div>
                                                {selectedPayment.updatedAt && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="text-muted-foreground">
                                                            Updated
                                                        </span>
                                                        <span className="text-right font-medium text-foreground">
                                                            {formatDateTime(
                                                                selectedPayment.updatedAt,
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                        <SheetClose
                                            render={
                                                <Button
                                                    variant="outline"
                                                    className="h-10 w-full rounded-xl"
                                                >
                                                    Close receipt
                                                </Button>
                                            }
                                        />
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </SheetPortal>
                </Sheet>
            </main>
        </MotionConfig>
    );
}
