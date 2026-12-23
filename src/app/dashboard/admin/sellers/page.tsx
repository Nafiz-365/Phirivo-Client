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
    ExternalLink,
    Eye,
    FileText,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldCheck,
    Store,
    Users,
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

type ApplicationStatus = "pending" | "approved" | "rejected";
type StatusFilter = "all" | ApplicationStatus | "suspended";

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

interface SummaryCardConfig {
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    iconClass: string;
    active: boolean;
    onClick: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "suspended", label: "Suspended" },
];

const ACTION_ICONS: Record<PendingDecision["kind"], LucideIcon> = {
    approved: CheckCircle2,
    rejected: XCircle,
    suspend: ShieldAlert,
    unsuspend: CheckCircle2,
};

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

function formatCount(value: number) {
    return (Number.isFinite(value) ? value : 0).toLocaleString("en-BD");
}

function renderStatusBadge(app: SellerApplication) {
    if (app.sellerStatus === "suspended") {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-destructive/40 bg-destructive/5 text-destructive"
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
                <span className="mt-1 block truncate font-display text-xl font-bold tabular-nums sm:text-2xl">
                    {formatCount(value)}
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

function AdminSellersSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading seller applications...</span>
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
                                <Skeleton className="h-6 w-12" />
                                <Skeleton className="h-3 w-20" />
                            </div>
                            <Skeleton className="size-10 shrink-0 rounded-xl" />
                        </div>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Skeleton className="h-10 flex-1 rounded-xl" />
                            <Skeleton className="h-10 w-24 rounded-xl" />
                        </div>
                        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-7 w-24 rounded-full"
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
                                        <Skeleton className="h-3 w-56" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-5 w-20 rounded-lg" />
                                    <Skeleton className="h-5 w-20 rounded-lg" />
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

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        pending: counts.pending,
        approved: counts.approved,
        rejected: counts.rejected,
        suspended: counts.suspended,
    };

    const filteredApps = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allApps.filter((app) => {
            if (statusFilter === "suspended") {
                if (app.sellerStatus !== "suspended") return false;
            } else if (
                statusFilter !== "all" &&
                app.status !== statusFilter
            ) {
                return false;
            }
            if (q) {
                const haystack = [
                    app.businessName,
                    app.businessDescription,
                    app.userId,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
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

    const summaryCards: Array<SummaryCardConfig & { key: StatusFilter }> = [
        {
            key: "all",
            label: "Total",
            value: counts.total,
            hint: "All applications",
            icon: Store,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
        },
        {
            key: "pending",
            label: "Pending",
            value: counts.pending,
            hint: "Awaiting review",
            icon: Clock,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "pending",
            onClick: () => setStatusFilter("pending"),
        },
        {
            key: "approved",
            label: "Approved",
            value: counts.approved,
            hint: "Approved applications",
            icon: ShieldCheck,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "approved",
            onClick: () => setStatusFilter("approved"),
        },
        {
            key: "rejected",
            label: "Rejected",
            value: counts.rejected,
            hint: "Declined applications",
            icon: XCircle,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "rejected",
            onClick: () => setStatusFilter("rejected"),
        },
        {
            key: "suspended",
            label: "Suspended",
            value: counts.suspended,
            hint:
                counts.suspended > 0
                    ? "Seller access paused"
                    : "No suspended sellers",
            icon: ShieldAlert,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "suspended",
            onClick: () => setStatusFilter("suspended"),
        },
    ];

    const pendingCopy = pendingDecision
        ? confirmationCopy[pendingDecision.kind]
        : null;
    const PendingIcon = pendingDecision
        ? ACTION_ICONS[pendingDecision.kind]
        : null;

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Seller applications"
                    description="Review business details and identity documents before approving sellers."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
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
                    <Button
                        nativeButton={false}
                        size="sm"
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/users" />}
                    >
                        <Users aria-hidden="true" />
                        Manage users
                    </Button>
                </DashboardPageHeader>

                {applicationsQuery.isLoading ? (
                    <AdminSellersSkeleton />
                ) : applicationsQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load seller applications
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={applicationsQuery.isFetching}
                                onClick={() =>
                                    void applicationsQuery.refetch()
                                }
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        applicationsQuery.isFetching &&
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
                            aria-label="Seller application summary"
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
                                                placeholder="Search by business name, description, or user ID..."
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

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Status
                                            </span>
                                            {STATUS_FILTERS.map((item) => {
                                                const isActive =
                                                    statusFilter === item.value;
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
                                                                          "pending" &&
                                                                      counts.pending >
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
                        </Reveal>

                        {filteredApps.length === 0 ? (
                            <Reveal delay={0.28} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <Store
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allApps.length === 0
                                            ? "No seller applications yet"
                                            : "No matching applications"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allApps.length === 0
                                            ? "New applications will appear here when buyers apply to become sellers."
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
                                        <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Seller applications with business
                                                details, identity document
                                                status, moderation status, and
                                                submission date.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Business
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Document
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
                                                        Submitted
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
                                                {filteredApps.map((app) => (
                                                    <tr
                                                        key={app._id}
                                                        onClick={() =>
                                                            setSelectedApp(app)
                                                        }
                                                        className="cursor-pointer transition-colors hover:bg-muted/30 focus-within:bg-muted/20"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-primary/5 text-primary">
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
                                                                    <p className="line-clamp-1 text-xs text-muted-foreground">
                                                                        {app.businessDescription ||
                                                                            "No description provided"}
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
                                                            {renderStatusBadge(
                                                                app,
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <CalendarDays
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                                {formatDate(
                                                                    app.createdAt,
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

                                {/* Mobile cards */}
                                <div className="grid gap-3 md:hidden">
                                    {filteredApps.map((app) => (
                                        <Card
                                            key={app._id}
                                            className="rounded-2xl shadow-xs"
                                        >
                                            <CardContent className="space-y-3">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-primary/5 text-primary">
                                                            <Store
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="truncate font-display text-sm font-semibold text-foreground">
                                                                {
                                                                    app.businessName
                                                                }
                                                            </p>
                                                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                                                {app.businessDescription ||
                                                                    "No description provided"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0">
                                                        {renderStatusBadge(
                                                            app,
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <FileText
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        {app.nidOrDocument
                                                            ? "ID uploaded"
                                                            : "No ID document"}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        {formatDate(
                                                            app.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                <Button
                                                    size="sm"
                                                    variant={
                                                        app.status === "pending"
                                                            ? "default"
                                                            : "outline"
                                                    }
                                                    className="h-9 w-full rounded-xl"
                                                    onClick={() =>
                                                        setSelectedApp(app)
                                                    }
                                                >
                                                    <Eye
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    Review application
                                                </Button>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </Reveal>
                        )}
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
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[32rem]"
                        >
                            {selectedApp && (
                                <>
                                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="truncate font-display text-lg font-bold">
                                                Application review
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                                                Verify business details and
                                                identity document before
                                                deciding.
                                            </DialogPrimitive.Description>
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

                                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-muted/15 p-5">
                                        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                                            <div className="flex items-start gap-3">
                                                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                                    <Store
                                                        aria-hidden="true"
                                                        className="size-5"
                                                    />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                        Business
                                                    </p>
                                                    <h2 className="mt-0.5 font-display text-xl font-bold text-foreground">
                                                        {
                                                            selectedApp.businessName
                                                        }
                                                    </h2>
                                                </div>
                                                <div className="shrink-0">
                                                    {renderStatusBadge(
                                                        selectedApp,
                                                    )}
                                                </div>
                                            </div>

                                            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3 text-sm">
                                                <div className="space-y-0.5">
                                                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3"
                                                        />
                                                        Submitted
                                                    </dt>
                                                    <dd className="font-medium">
                                                        {formatDate(
                                                            selectedApp.createdAt,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                        Reviewed
                                                    </dt>
                                                    <dd className="font-medium">
                                                        {formatDate(
                                                            selectedApp.reviewedAt,
                                                        )}
                                                    </dd>
                                                </div>
                                            </dl>

                                            <div className="mt-3 rounded-xl bg-muted/35 px-3 py-2">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Applicant reference
                                                </p>
                                                <p className="mt-0.5 break-all font-mono text-[11px] text-muted-foreground">
                                                    {selectedApp.userId}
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
                                                <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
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
                                                                Private ·
                                                                admin-only
                                                                access
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        nativeButton={false}
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-9 shrink-0 rounded-xl bg-background sm:h-8"
                                                        render={
                                                            <a
                                                                href={`/api/admin/seller-applications/${selectedApp._id}/document`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            />
                                                        }
                                                    >
                                                        Open document
                                                        <ExternalLink
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-destructive">
                                                    <AlertTriangle
                                                        aria-hidden="true"
                                                        className="mt-0.5 size-4 shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold">
                                                            No identity document
                                                            uploaded
                                                        </p>
                                                        <p className="mt-1 text-xs leading-5">
                                                            Approval is blocked
                                                            until the applicant
                                                            uploads a
                                                            verification
                                                            document.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Sticky Decision Footer */}
                                    {selectedApp.status !== "rejected" && (
                                        <div className="shrink-0 space-y-2.5 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                            {selectedApp.status === "pending" &&
                                                !selectedApp.nidOrDocument && (
                                                    <p className="flex items-start gap-1.5 text-xs leading-5 text-destructive">
                                                        <AlertTriangle
                                                            aria-hidden="true"
                                                            className="mt-0.5 size-3.5 shrink-0"
                                                        />
                                                        Upload an identity
                                                        document before
                                                        approving this
                                                        application.
                                                    </p>
                                                )}

                                            {selectedApp.status ===
                                                "pending" && (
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

                                            {selectedApp.status ===
                                                "approved" && (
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
                                                    "suspended" ? (
                                                        <CheckCircle2
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                    ) : (
                                                        <ShieldAlert
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                    )}
                                                    {selectedApp.sellerStatus ===
                                                    "suspended"
                                                        ? "Unsuspend seller"
                                                        : "Suspend seller"}
                                                </Button>
                                            )}
                                        </div>
                                    )}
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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingDecision &&
                                pendingCopy &&
                                PendingIcon && (
                                    <>
                                        <div className="flex items-start gap-3">
                                            <span
                                                className={cn(
                                                    "grid size-10 shrink-0 place-items-center rounded-xl",
                                                    pendingCopy.destructive
                                                        ? "bg-destructive/10 text-destructive"
                                                        : "bg-primary/10 text-primary",
                                                )}
                                            >
                                                <PendingIcon
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                    {pendingCopy.title}
                                                </DialogPrimitive.Title>
                                                <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                    {pendingCopy.body}
                                                </DialogPrimitive.Description>
                                            </div>
                                        </div>

                                        <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/35 p-3">
                                            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                                <Store
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-foreground">
                                                    {
                                                        pendingDecision
                                                            .application
                                                            .businessName
                                                    }
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    Seller application
                                                </p>
                                            </div>
                                            <div className="ml-auto hidden shrink-0 sm:block">
                                                {renderStatusBadge(
                                                    pendingDecision.application,
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-10 rounded-xl"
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
                                                    pendingCopy.destructive
                                                        ? "destructive"
                                                        : "default"
                                                }
                                                className="h-10 rounded-xl"
                                                disabled={
                                                    decisionMutation.isPending
                                                }
                                                onClick={() =>
                                                    decisionMutation.mutate(
                                                        pendingDecision,
                                                    )
                                                }
                                            >
                                                {decisionMutation.isPending ? (
                                                    <RefreshCw
                                                        aria-hidden="true"
                                                        className="size-4 animate-spin"
                                                    />
                                                ) : (
                                                    <PendingIcon
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                )}
                                                {decisionMutation.isPending
                                                    ? "Updating..."
                                                    : pendingCopy.confirmLabel}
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
