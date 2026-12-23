"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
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
    Undo2,
    X,
    XCircle,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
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

    async function copyValue(key: string, value?: string) {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            window.setTimeout(
                () => setCopiedKey((current) => (current === key ? null : current)),
                1600,
            );
        } catch {
            // Clipboard unavailable
        }
    }

    const summaryCards = [
        { label: "Total txns", value: counts.total, icon: Receipt },
        {
            label: "Paid volume",
            value: `${counts.paidVolume.toLocaleString("en-BD")} BDT`,
            icon: CreditCard,
        },
        { label: "Paid", value: counts.paidCount, icon: CheckCircle2 },
        { label: "Pending", value: counts.pending, icon: Clock },
        { label: "Refunded", value: counts.refunded, icon: Undo2 },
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
                            Transactions
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Audit Stripe payment attempts, settled revenue, and
                            refund records.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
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
                </motion.div>

                {/* Summary strip */}
                <section
                    aria-label="Transaction summary"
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
                                        {paymentsQuery.isLoading ? "—" : value}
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
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <Search
                                    aria-hidden="true"
                                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    suppressHydrationWarning
                                    placeholder="Search transaction ID, order ID, or customer email..."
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
                                            {item.value === "failed" &&
                                                counts.failed > 0 && (
                                                    <span
                                                        className={cn(
                                                            "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                                            isActive
                                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                                : "bg-destructive/15 text-destructive",
                                                        )}
                                                    >
                                                        {counts.failed}
                                                    </span>
                                                )}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
                                Showing{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {filteredPayments.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {allPayments.length}
                                </span>{" "}
                                transactions
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Transactions list */}
                {paymentsQuery.isLoading ? (
                    <div className="space-y-2.5">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-14 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : paymentsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load transactions. Click Refresh to try
                            again.
                        </CardContent>
                    </Card>
                ) : filteredPayments.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <CreditCard
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                No matching transactions
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Try adjusting your search or status filter.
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
                                            <th className="px-4 py-3">
                                                Transaction
                                            </th>
                                            <th className="px-4 py-3">Order</th>
                                            <th className="px-4 py-3">
                                                Method
                                            </th>
                                            <th className="px-4 py-3">
                                                Amount
                                            </th>
                                            <th className="px-4 py-3">
                                                Status
                                            </th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredPayments.map((payment) => (
                                            <tr
                                                key={payment._id}
                                                onClick={() =>
                                                    setSelectedPayment(payment)
                                                }
                                                className="cursor-pointer transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                                            <CreditCard
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </span>
                                                        <span className="font-mono text-xs font-medium text-foreground">
                                                            {shortId(
                                                                payment.transactionId,
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                                                    {shortId(
                                                        payment.orderId,
                                                        "#",
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs font-medium capitalize text-foreground">
                                                    {payment.method || "stripe"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 font-display font-semibold text-primary tabular-nums">
                                                    {payment.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    {renderStatusBadge(
                                                        payment.status,
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                    {formatDate(
                                                        payment.createdAt,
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
                                                                setSelectedPayment(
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
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>

                        {/* Mobile compact cards */}
                        <div className="grid gap-2.5 md:hidden">
                            {filteredPayments.map((payment) => (
                                <Card
                                    key={payment._id}
                                    className="rounded-xl shadow-xs"
                                >
                                    <CardContent className="space-y-2.5 p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="font-mono text-xs font-semibold text-foreground">
                                                    {shortId(
                                                        payment.transactionId,
                                                    )}
                                                </p>
                                                <p className="mt-0.5 font-display text-sm font-bold text-primary tabular-nums">
                                                    {payment.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </p>
                                            </div>
                                            {renderStatusBadge(payment.status)}
                                        </div>

                                        <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
                                            <span className="capitalize">
                                                {payment.method || "stripe"} ·{" "}
                                                {formatDate(payment.createdAt)}
                                            </span>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 rounded-lg"
                                                onClick={() =>
                                                    setSelectedPayment(payment)
                                                }
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Receipt
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </>
                )}

                {/* Receipt Sheet */}
                <Sheet
                    open={Boolean(selectedPayment)}
                    onOpenChange={(open) => {
                        if (!open) setSelectedPayment(null);
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[29rem]"
                        >
                            {selectedPayment && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Payment receipt
                                            </DialogPrimitive.Title>
                                            <p className="text-xs text-muted-foreground">
                                                Transaction metadata from Stripe
                                            </p>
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

                                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                                        {/* Hero amount block */}
                                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/35 p-5">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Amount ({currency})
                                                </p>
                                                <p className="mt-1 font-display text-3xl font-bold text-primary tabular-nums">
                                                    {selectedPayment.amount.toLocaleString(
                                                        "en-BD",
                                                    )}{" "}
                                                    BDT
                                                </p>
                                            </div>
                                            {renderStatusBadge(
                                                selectedPayment.status,
                                            )}
                                        </div>

                                        {/* Identifiers */}
                                        <div className="space-y-2.5">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Identifiers
                                            </h3>
                                            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-xs">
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
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label="Copy transaction ID"
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "txn",
                                                                    selectedPayment.transactionId,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "txn" ? (
                                                                <Check className="size-3.5 text-primary" />
                                                            ) : (
                                                                <Copy className="size-3.5" />
                                                            )}
                                                        </Button>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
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
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label="Copy order ID"
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "order",
                                                                    selectedPayment.orderId,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "order" ? (
                                                                <Check className="size-3.5 text-primary" />
                                                            ) : (
                                                                <Copy className="size-3.5" />
                                                            )}
                                                        </Button>
                                                    )}
                                                </div>

                                                {paymentIntent && (
                                                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                                                        <div className="min-w-0">
                                                            <p className="text-muted-foreground">
                                                                Stripe Payment
                                                                Intent
                                                            </p>
                                                            <p className="mt-0.5 truncate font-mono font-medium text-foreground">
                                                                {paymentIntent}
                                                            </p>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            className="size-8 shrink-0 rounded-lg"
                                                            aria-label="Copy payment intent ID"
                                                            onClick={() =>
                                                                void copyValue(
                                                                    "pi",
                                                                    paymentIntent,
                                                                )
                                                            }
                                                        >
                                                            {copiedKey ===
                                                            "pi" ? (
                                                                <Check className="size-3.5 text-primary" />
                                                            ) : (
                                                                <Copy className="size-3.5" />
                                                            )}
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Gateway summary */}
                                        <div className="space-y-2.5">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Gateway summary
                                            </h3>
                                            <div className="space-y-2.5 rounded-2xl border border-border bg-card p-4 text-xs">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-muted-foreground">
                                                        Method
                                                    </span>
                                                    <span className="font-medium capitalize text-foreground">
                                                        {selectedPayment.method ||
                                                            "stripe"}
                                                    </span>
                                                </div>
                                                {customerName && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="text-muted-foreground">
                                                            Customer name
                                                        </span>
                                                        <span className="truncate font-medium text-foreground">
                                                            {customerName}
                                                        </span>
                                                    </div>
                                                )}
                                                {customerEmail && (
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="text-muted-foreground">
                                                            Customer email
                                                        </span>
                                                        <span className="truncate font-medium text-foreground">
                                                            {customerEmail}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
                                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Recorded
                                                    </span>
                                                    <span className="font-medium text-foreground">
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
                                                        <span className="font-medium text-foreground">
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
