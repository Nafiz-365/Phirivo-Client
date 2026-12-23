"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    CalendarDays,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    FileText,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldCheck,
    Store,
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

type ApplicationStatus = "pending" | "approved" | "rejected";
type StatusFilter = "all" | ApplicationStatus;

interface SellerApplication {
    _id: string;
    userId: string;
    businessName: string;
    businessDescription?: string;
    nidOrDocument?: string;
    status: ApplicationStatus;
    sellerStatus?: string;
    isBanned?: boolean;
    reviewedAt?: string | null;
    createdAt?: string;
}

interface PendingDecision {
    application: SellerApplication;
    kind: "approved" | "rejected" | "suspend" | "unsuspend";
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
];

function formatDate(dateStr?: string | null) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function renderStatusBadge(app: SellerApplication) {
    if (app.sellerStatus === "suspended") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-destructive/40 text-destructive"
            >
                <ShieldAlert aria-hidden="true" className="size-3" />
                Suspended
            </Badge>
        );
    }
    if (app.status === "approved") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-primary/25 bg-primary/5 text-primary"
            >
                <CheckCircle2 aria-hidden="true" className="size-3" />
                Approved
            </Badge>
        );
    }
    if (app.status === "pending") {
        return (
            <Badge
                variant="secondary"
                className="gap-1 border border-accent/30 bg-accent/15 text-accent-foreground"
            >
                <Clock aria-hidden="true" className="size-3" />
                Pending
            </Badge>
        );
    }
    return (
        <Badge variant="destructive" className="gap-1">
            <XCircle aria-hidden="true" className="size-3" />
            Rejected
        </Badge>
    );
}

export default function AdminSellersPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selectedApp, setSelectedApp] = useState<SellerApplication | null>(
        null,
    );
    const [pendingDecision, setPendingDecision] =
        useState<PendingDecision | null>(null);

    const applicationsQuery = useQuery({
        queryKey: ["admin", "sellers"],
        queryFn: () =>
            bffGet<{ applications: SellerApplication[] }>(
                "/seller-applications",
            ),
    });

    const decisionMutation = useMutation({
        mutationFn: async ({ application, kind }: PendingDecision) => {
            if (kind === "suspend" || kind === "unsuspend") {
                return bffPatch(`/admin/users/${application.userId}`, {
                    sellerStatus: kind === "suspend" ? "suspended" : "approved",
                    status: kind === "suspend" ? "suspended" : "active",
                });
            }
            return bffPatch(`/seller-applications/${application._id}`, {
                status: kind,
            });
        },
        onSuccess: (_data, variables) => {
            const labels: Record<PendingDecision["kind"], string> = {
                approved: "Seller application approved.",
                rejected: "Seller application rejected.",
                suspend: "Seller suspended.",
                unsuspend: "Seller unsuspended.",
            };
            toast.success(labels[variables.kind]);
            setPendingDecision(null);
            setSelectedApp((current) => {
                if (!current || current._id !== variables.application._id) {
                    return current;
                }
                if (variables.kind === "suspend") {
                    return { ...current, sellerStatus: "suspended" };
                }
                if (variables.kind === "unsuspend") {
                    return { ...current, sellerStatus: "approved" };
                }
                return {
                    ...current,
                    status: variables.kind,
                    sellerStatus: variables.kind,
                    reviewedAt: new Date().toISOString(),
                };
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "sellers"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "users"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allApps = useMemo(
        () => applicationsQuery.data?.applications ?? [],
        [applicationsQuery.data?.applications],
    );

    const counts = useMemo(() => {
        let pending = 0;
        let approved = 0;
        let rejected = 0;
        let suspended = 0;
        for (const app of allApps) {
            if (app.sellerStatus === "suspended") suspended += 1;
            if (app.status === "pending") pending += 1;
            if (app.status === "approved") approved += 1;
            if (app.status === "rejected") rejected += 1;
        }
        return { total: allApps.length, pending, approved, rejected, suspended };
    }, [allApps]);

    const filteredApps = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allApps.filter((app) => {
            if (statusFilter !== "all" && app.status !== statusFilter) {
                return false;
            }
            if (q) {
                const hay = [app.businessName, app.businessDescription, app.userId]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [allApps, search, statusFilter]);

    const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all";

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    const confirmationCopy: Record<
        PendingDecision["kind"],
        { title: string; body: string; confirmLabel: string; destructive: boolean }
    > = {
        approved: {
            title: "Approve this seller?",
            body: "Their account will be promoted to an approved seller immediately and they can submit listings.",
            confirmLabel: "Approve seller",
            destructive: false,
        },
        rejected: {
            title: "Reject this application?",
            body: "The applicant will be notified and can update their details and reapply later.",
            confirmLabel: "Reject application",
            destructive: true,
        },
        suspend: {
            title: "Suspend this seller?",
            body: "They will lose access to seller tools and APIs until unsuspended.",
            confirmLabel: "Suspend seller",
            destructive: true,
        },
        unsuspend: {
            title: "Unsuspend this seller?",
            body: "Their approved seller status and dashboard access will be restored.",
            confirmLabel: "Unsuspend seller",
            destructive: false,
        },
    };

    const summaryCards = [
        { label: "Total", value: counts.total, icon: Store },
        { label: "Pending", value: counts.pending, icon: Clock },
        { label: "Approved", value: counts.approved, icon: ShieldCheck },
        { label: "Rejected", value: counts.rejected, icon: XCircle },
        { label: "Suspended", value: counts.suspended, icon: ShieldAlert },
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
                            Seller Applications
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review business details and identity documents before
                            approving sellers.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
                        disabled={applicationsQuery.isFetching}
                        onClick={() => void applicationsQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                applicationsQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                </motion.div>

                {/* Summary strip */}
                <section
                    aria-label="Seller application summary"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <Card key={label} className="rounded-xl shadow-xs">
                            <CardContent className="flex items-center justify-between gap-2 p-3.5">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-muted-foreground">
                                        {label}
                                    </p>
                                    <p className="mt-0.5 font-display text-xl font-bold tabular-nums sm:text-2xl">
                                        {applicationsQuery.isLoading
                                            ? "—"
                                            : value}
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
                                    placeholder="Search by business name or description..."
                                    aria-label="Search seller applications"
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
                                            {item.value === "pending" &&
                                                counts.pending > 0 && (
                                                    <span
                                                        className={cn(
                                                            "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                                            isActive
                                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                                : "bg-accent/20 text-accent-foreground",
                                                        )}
                                                    >
                                                        {counts.pending}
                                                    </span>
                                                )}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
                                Showing{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {filteredApps.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {allApps.length}
                                </span>{" "}
                                applications
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Applications list */}
                {applicationsQuery.isLoading ? (
                    <div className="space-y-2.5">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-14 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : applicationsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load seller applications. Click Refresh to
                            try again.
                        </CardContent>
                    </Card>
                ) : filteredApps.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <Store aria-hidden="true" className="size-5" />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                No matching applications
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
                                                Business
                                            </th>
                                            <th className="px-4 py-3">
                                                Document
                                            </th>
                                            <th className="px-4 py-3">
                                                Status
                                            </th>
                                            <th className="px-4 py-3">
                                                Submitted
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredApps.map((app) => (
                                            <tr
                                                key={app._id}
                                                onClick={() =>
                                                    setSelectedApp(app)
                                                }
                                                className="cursor-pointer transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-primary/5 text-primary">
                                                            <Store
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </span>
                                                        <div className="min-w-0 max-w-sm">
                                                            <p className="truncate font-semibold text-foreground">
                                                                {
                                                                    app.businessName
                                                                }
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {app.businessDescription ||
                                                                    "—"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    {app.nidOrDocument ? (
                                                        <Badge
                                                            variant="outline"
                                                            className="gap-1 border-primary/25 bg-primary/5 text-primary"
                                                        >
                                                            <FileText
                                                                aria-hidden="true"
                                                                className="size-3"
                                                            />
                                                            Uploaded
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="outline"
                                                            className="gap-1 text-muted-foreground"
                                                        >
                                                            Missing
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    {renderStatusBadge(app)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                    {formatDate(app.createdAt)}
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
                                                            variant={
                                                                app.status ===
                                                                "pending"
                                                                    ? "default"
                                                                    : "outline"
                                                            }
                                                            className="h-8 rounded-lg"
                                                            onClick={() =>
                                                                setSelectedApp(
                                                                    app,
                                                                )
                                                            }
                                                        >
                                                            <Eye
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            Review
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
                            {filteredApps.map((app) => (
                                <Card
                                    key={app._id}
                                    className="rounded-xl shadow-xs"
                                >
                                    <CardContent className="space-y-2.5 p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate font-display text-sm font-semibold text-foreground">
                                                    {app.businessName}
                                                </p>
                                                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                                    {app.businessDescription ||
                                                        "No description"}
                                                </p>
                                            </div>
                                            {renderStatusBadge(app)}
                                        </div>

                                        <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <FileText
                                                    aria-hidden="true"
                                                    className="size-3"
                                                />
                                                {app.nidOrDocument
                                                    ? "ID uploaded"
                                                    : "No ID doc"}
                                            </span>
                                            <Button
                                                size="sm"
                                                variant={
                                                    app.status === "pending"
                                                        ? "default"
                                                        : "outline"
                                                }
                                                className="h-8 rounded-lg"
                                                onClick={() =>
                                                    setSelectedApp(app)
                                                }
                                            >
                                                <Eye
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Review
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </>
                )}

                {/* Seller Application Review Sheet */}
                <Sheet
                    open={Boolean(selectedApp)}
                    onOpenChange={(open) => {
                        if (!open) setSelectedApp(null);
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[30rem]"
                        >
                            {selectedApp && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="truncate font-display text-lg font-bold">
                                                Application review
                                            </DialogPrimitive.Title>
                                            <p className="text-xs text-muted-foreground">
                                                Verify business details and ID
                                                before deciding
                                            </p>
                                        </div>
                                        <SheetClose
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label="Close review drawer"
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
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                                    Business name
                                                </p>
                                                <h2 className="mt-1 font-display text-xl font-bold text-foreground">
                                                    {selectedApp.businessName}
                                                </h2>
                                            </div>
                                            {renderStatusBadge(selectedApp)}
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-muted/35 p-4 text-sm">
                                            <div className="space-y-0.5">
                                                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <CalendarDays
                                                        aria-hidden="true"
                                                        className="size-3"
                                                    />
                                                    Submitted
                                                </p>
                                                <p className="font-medium">
                                                    {formatDate(
                                                        selectedApp.createdAt,
                                                    )}
                                                </p>
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Reviewed
                                                </p>
                                                <p className="font-medium">
                                                    {formatDate(
                                                        selectedApp.reviewedAt,
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Business description
                                            </h3>
                                            <div className="rounded-2xl border border-border bg-card p-4 text-sm leading-6 whitespace-pre-wrap text-foreground">
                                                {selectedApp.businessDescription ||
                                                    "No description provided."}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Identity document (private)
                                            </h3>
                                            {selectedApp.nidOrDocument ? (
                                                <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                                            <FileText
                                                                aria-hidden="true"
                                                                className="size-5"
                                                            />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold text-foreground">
                                                                Uploaded
                                                                verification
                                                                document
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                Served via
                                                                admin-only proxy
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        nativeButton={false}
                                                        size="sm"
                                                        variant="outline"
                                                        className="shrink-0 rounded-lg bg-background"
                                                        render={
                                                            <a
                                                                href={`/api/admin/seller-applications/${selectedApp._id}/document`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            />
                                                        }
                                                    >
                                                        Open
                                                        <ExternalLink
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
                                                    Applicant has not uploaded
                                                    an identity document yet.
                                                    Cannot approve until
                                                    uploaded.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Sticky Decision Footer */}
                                    <div className="shrink-0 space-y-2 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                        {selectedApp.status === "pending" && (
                                            <div className="flex gap-2">
                                                <Button
                                                    className="h-10 flex-1 rounded-xl font-semibold"
                                                    disabled={
                                                        decisionMutation.isPending ||
                                                        !selectedApp.nidOrDocument
                                                    }
                                                    onClick={() =>
                                                        setPendingDecision({
                                                            application:
                                                                selectedApp,
                                                            kind: "approved",
                                                        })
                                                    }
                                                >
                                                    <CheckCircle2
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Approve
                                                </Button>
                                                <Button
                                                    variant="destructive"
                                                    className="h-10 flex-1 rounded-xl font-semibold"
                                                    disabled={
                                                        decisionMutation.isPending
                                                    }
                                                    onClick={() =>
                                                        setPendingDecision({
                                                            application:
                                                                selectedApp,
                                                            kind: "rejected",
                                                        })
                                                    }
                                                >
                                                    <XCircle
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Reject
                                                </Button>
                                            </div>
                                        )}

                                        {selectedApp.status === "approved" && (
                                            <Button
                                                variant={
                                                    selectedApp.sellerStatus ===
                                                    "suspended"
                                                        ? "default"
                                                        : "destructive"
                                                }
                                                className="h-10 w-full rounded-xl font-semibold"
                                                disabled={
                                                    decisionMutation.isPending
                                                }
                                                onClick={() =>
                                                    setPendingDecision({
                                                        application:
                                                            selectedApp,
                                                        kind:
                                                            selectedApp.sellerStatus ===
                                                            "suspended"
                                                                ? "unsuspend"
                                                                : "suspend",
                                                    })
                                                }
                                            >
                                                {selectedApp.sellerStatus ===
                                                "suspended"
                                                    ? "Unsuspend seller"
                                                    : "Suspend seller"}
                                            </Button>
                                        )}
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </SheetPortal>
                </Sheet>

                {/* Confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingDecision)}
                    onOpenChange={(open) => {
                        if (!open && !decisionMutation.isPending) {
                            setPendingDecision(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingDecision && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        {
                                            confirmationCopy[
                                                pendingDecision.kind
                                            ].title
                                        }
                                    </DialogPrimitive.Title>
                                    <p className="mt-1.5 text-sm font-medium text-foreground">
                                        {pendingDecision.application.businessName}
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        {
                                            confirmationCopy[
                                                pendingDecision.kind
                                            ].body
                                        }
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
                                            disabled={
                                                decisionMutation.isPending
                                            }
                                            onClick={() =>
                                                setPendingDecision(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={
                                                confirmationCopy[
                                                    pendingDecision.kind
                                                ].destructive
                                                    ? "destructive"
                                                    : "default"
                                            }
                                            className="rounded-xl"
                                            disabled={
                                                decisionMutation.isPending
                                            }
                                            onClick={() =>
                                                decisionMutation.mutate(
                                                    pendingDecision,
                                                )
                                            }
                                        >
                                            {decisionMutation.isPending
                                                ? "Updating..."
                                                : confirmationCopy[
                                                      pendingDecision.kind
                                                  ].confirmLabel}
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
