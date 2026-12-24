"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    Ban,
    CalendarDays,
    CheckCircle2,
    Eye,
    RefreshCw,
    RotateCcw,
    Search,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Store,
    UserCheck,
    Users,
    X,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { CopyableValueRow } from "@/components/dashboard/CopyableValueRow";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
    SidebarPanel,
    useSidebarSelection,
} from "@/components/dashboard/SidebarPanel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet, bffPatch } from "@/lib/server-api";
import { cn } from "@/lib/utils";

type UserRole = "user" | "seller" | "admin";

interface AdminUser {
    _id: string;
    name?: string;
    email?: string;
    image?: string | null;
    role?: UserRole;
    sellerStatus?: string;
    status?: string;
    isBanned?: boolean;
    businessName?: string;
    phone?: string;
    createdAt?: string;
}

type RoleFilter = "all" | "user" | "seller" | "admin";
type StatusFilter = "all" | "active" | "banned" | "suspended";

interface PendingAction {
    user: AdminUser;
    kind: "ban" | "unban" | "promote" | "suspend" | "unsuspend";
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

const ROLE_FILTERS: Array<{ value: RoleFilter; label: string }> = [
    { value: "all", label: "All roles" },
    { value: "user", label: "Buyers" },
    { value: "seller", label: "Sellers" },
    { value: "admin", label: "Admins" },
];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "banned", label: "Banned" },
    { value: "suspended", label: "Suspended" },
];

const ACTION_ICONS: Record<PendingAction["kind"], LucideIcon> = {
    ban: Ban,
    unban: CheckCircle2,
    promote: UserCheck,
    suspend: ShieldAlert,
    unsuspend: CheckCircle2,
};

function formatJoined(dateStr?: string) {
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

function getInitials(name?: string, email?: string) {
    const source = (name || email || "U").trim();
    return (
        source
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() || "U"
    );
}

function isUserSuspended(user: AdminUser) {
    return user.status === "suspended" || user.sellerStatus === "suspended";
}

function userMeta(user: AdminUser) {
    return [user.businessName, user.phone].filter(Boolean).join(" · ");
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

function RoleBadge({ role }: { role?: UserRole }) {
    if (role === "admin") {
        return (
            <Badge className="gap-1 bg-primary text-primary-foreground">
                <Shield aria-hidden="true" className="size-3" />
                Admin
            </Badge>
        );
    }
    if (role === "seller") {
        return (
            <Badge
                variant="secondary"
                className="gap-1 border border-accent/30 bg-accent/15 text-accent-foreground"
            >
                <Store aria-hidden="true" className="size-3" />
                Seller
            </Badge>
        );
    }
    return (
        <Badge variant="outline" className="gap-1">
            <Users aria-hidden="true" className="size-3" />
            Buyer
        </Badge>
    );
}

function UserStatusBadges({ user }: { user: AdminUser }) {
    const suspended = isUserSuspended(user);
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {user.isBanned ? (
                <Badge variant="destructive" className="gap-1">
                    <Ban aria-hidden="true" className="size-3" />
                    Banned
                </Badge>
            ) : suspended ? (
                <Badge
                    variant="outline"
                    className="gap-1 border-destructive/40 bg-destructive/5 text-destructive"
                >
                    <ShieldAlert aria-hidden="true" className="size-3" />
                    Suspended
                </Badge>
            ) : (
                <Badge
                    variant="outline"
                    className="gap-1 border-primary/25 bg-primary/5 text-primary"
                >
                    <CheckCircle2 aria-hidden="true" className="size-3" />
                    Active
                </Badge>
            )}

            {user.role === "seller" &&
                user.sellerStatus &&
                user.sellerStatus !== "suspended" && (
                    <Badge variant="outline" className="capitalize">
                        {user.sellerStatus}
                    </Badge>
                )}
        </div>
    );
}

function UserAvatar({
    user,
    className,
}: {
    user: AdminUser;
    className?: string;
}) {
    return (
        <Avatar className={cn("shrink-0", className)}>
            {user.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback className="text-xs font-semibold">
                {getInitials(user.name, user.email)}
            </AvatarFallback>
        </Avatar>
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

function AdminUsersSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading users...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between gap-2.5 rounded-2xl bg-card p-3 shadow-xs ring-1 ring-foreground/10"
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
                            {Array.from({ length: 8 }).map((_, index) => (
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
                                    <Skeleton className="size-10 shrink-0 rounded-full" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-3 w-48" />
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

export default function AdminUsersPage() {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(
        null,
    );
    const sidebar = useSidebarSelection<string>();

    const usersQuery = useQuery({
        queryKey: ["admin", "users"],
        queryFn: () => bffGet<{ users: AdminUser[] }>("/admin/users"),
    });

    const actionMutation = useMutation({
        mutationFn: async ({ user, kind }: PendingAction) => {
            if (kind === "ban") {
                return bffPatch(`/admin/users/${user._id}`, { isBanned: true });
            }
            if (kind === "unban") {
                return bffPatch(`/admin/users/${user._id}`, {
                    isBanned: false,
                });
            }
            if (kind === "promote") {
                return bffPatch(`/admin/users/${user._id}`, {
                    role: "seller",
                    sellerStatus: "approved",
                });
            }
            if (kind === "suspend") {
                return bffPatch(`/admin/users/${user._id}`, {
                    sellerStatus: "suspended",
                    status: "suspended",
                });
            }
            return bffPatch(`/admin/users/${user._id}`, {
                sellerStatus: "approved",
                status: "active",
            });
        },
        onSuccess: (_data, variables) => {
            const labels: Record<PendingAction["kind"], string> = {
                ban: "User banned.",
                unban: "User unbanned.",
                promote: "User promoted to approved seller.",
                suspend: "Seller suspended.",
                unsuspend: "Seller unsuspended.",
            };
            toast.success(labels[variables.kind]);
            setPendingAction(null);
            void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
            void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allUsers = useMemo(
        () => usersQuery.data?.users ?? [],
        [usersQuery.data?.users],
    );

    const selectedUser = useMemo(
        () =>
            sidebar.item
                ? (allUsers.find((user) => user._id === sidebar.item) ?? null)
                : null,
        [allUsers, sidebar.item],
    );
    const selectedUserIsSelf =
        Boolean(currentUser?.id) && currentUser?.id === selectedUser?._id;

    const counts = useMemo(() => {
        let buyers = 0;
        let sellers = 0;
        let admins = 0;
        let banned = 0;
        let suspended = 0;
        let active = 0;
        for (const user of allUsers) {
            if (user.role === "admin") admins += 1;
            else if (user.role === "seller") sellers += 1;
            else buyers += 1;
            if (user.isBanned) banned += 1;
            if (isUserSuspended(user)) suspended += 1;
            if (!user.isBanned && !isUserSuspended(user)) active += 1;
        }
        return {
            total: allUsers.length,
            buyers,
            sellers,
            admins,
            banned,
            suspended,
            active,
        };
    }, [allUsers]);

    const roleCounts: Record<RoleFilter, number> = {
        all: counts.total,
        user: counts.buyers,
        seller: counts.sellers,
        admin: counts.admins,
    };

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        active: counts.active,
        banned: counts.banned,
        suspended: counts.suspended,
    };

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allUsers.filter((user) => {
            if (
                roleFilter !== "all" &&
                (user.role || "user") !== roleFilter
            ) {
                return false;
            }
            if (statusFilter === "banned" && !user.isBanned) return false;
            if (statusFilter === "suspended" && !isUserSuspended(user)) {
                return false;
            }
            if (
                statusFilter === "active" &&
                (user.isBanned || isUserSuspended(user))
            ) {
                return false;
            }
            if (q) {
                const haystack = [
                    user.name,
                    user.email,
                    user.businessName,
                    user.phone,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [allUsers, search, roleFilter, statusFilter]);

    const hasActiveFilters =
        Boolean(search.trim()) || roleFilter !== "all" || statusFilter !== "all";

    function resetFilters() {
        setSearch("");
        setRoleFilter("all");
        setStatusFilter("all");
    }

    const summaryCards: Array<SummaryCardConfig & { key: string }> = [
        {
            key: "total",
            label: "Total users",
            value: counts.total,
            hint: "All registered accounts",
            icon: Users,
            iconClass: "bg-primary/10 text-primary",
            active: roleFilter === "all" && statusFilter === "all",
            onClick: () => {
                setRoleFilter("all");
                setStatusFilter("all");
            },
        },
        {
            key: "buyers",
            label: "Buyers",
            value: counts.buyers,
            hint: "Shopping accounts",
            icon: UserCheck,
            iconClass: "bg-primary/10 text-primary",
            active: roleFilter === "user",
            onClick: () => {
                setRoleFilter("user");
                setStatusFilter("all");
            },
        },
        {
            key: "sellers",
            label: "Sellers",
            value: counts.sellers,
            hint: "Seller accounts",
            icon: Store,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: roleFilter === "seller",
            onClick: () => {
                setRoleFilter("seller");
                setStatusFilter("all");
            },
        },
        {
            key: "admins",
            label: "Admins",
            value: counts.admins,
            hint: "Admin access",
            icon: Shield,
            iconClass: "bg-primary/10 text-primary",
            active: roleFilter === "admin",
            onClick: () => {
                setRoleFilter("admin");
                setStatusFilter("all");
            },
        },
        {
            key: "suspended",
            label: "Suspended",
            value: counts.suspended,
            hint:
                counts.suspended > 0
                    ? "Access currently restricted"
                    : "No suspended users",
            icon: ShieldAlert,
            iconClass: "bg-accent/15 text-accent-foreground",
            active: statusFilter === "suspended",
            onClick: () => {
                setRoleFilter("all");
                setStatusFilter("suspended");
            },
        },
        {
            key: "banned",
            label: "Banned",
            value: counts.banned,
            hint: counts.banned > 0 ? "Sign-in blocked" : "No banned users",
            icon: Ban,
            iconClass: "bg-destructive/10 text-destructive",
            active: statusFilter === "banned",
            onClick: () => {
                setRoleFilter("all");
                setStatusFilter("banned");
            },
        },
    ];

    function renderActions(user: AdminUser, compact = false) {
        const isSelf =
            Boolean(currentUser?.id) && currentUser?.id === user._id;
        if (isSelf) {
            return (
                <span
                    className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
                        compact && "w-full justify-center",
                    )}
                >
                    <Shield aria-hidden="true" className="size-3.5" />
                    Current admin
                </span>
            );
        }

        const suspended = isUserSuspended(user);
        const buttonClass = compact
            ? "h-9 flex-1 rounded-xl"
            : "h-8 rounded-lg";

        return (
            <div
                className={cn(
                    "flex flex-wrap items-center gap-1.5",
                    compact && "w-full",
                )}
            >
                {user.role === "user" && !user.isBanned && (
                    <Button
                        size="sm"
                        variant="outline"
                        className={buttonClass}
                        title="Promote to approved seller"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                            setPendingAction({ user, kind: "promote" })
                        }
                    >
                        <UserCheck aria-hidden="true" className="size-3.5" />
                        Promote
                    </Button>
                )}

                {user.role === "seller" && (
                    <Button
                        size="sm"
                        variant="outline"
                        className={buttonClass}
                        disabled={actionMutation.isPending}
                        onClick={() =>
                            setPendingAction({
                                user,
                                kind: suspended ? "unsuspend" : "suspend",
                            })
                        }
                    >
                        {suspended ? (
                            <CheckCircle2
                                aria-hidden="true"
                                className="size-3.5"
                            />
                        ) : (
                            <ShieldAlert
                                aria-hidden="true"
                                className="size-3.5"
                            />
                        )}
                        {suspended ? "Unsuspend" : "Suspend"}
                    </Button>
                )}

                <Button
                    size="sm"
                    variant={user.isBanned ? "outline" : "destructive"}
                    className={buttonClass}
                    disabled={actionMutation.isPending}
                    onClick={() =>
                        setPendingAction({
                            user,
                            kind: user.isBanned ? "unban" : "ban",
                        })
                    }
                >
                    <Ban aria-hidden="true" className="size-3.5" />
                    {user.isBanned ? "Unban" : "Ban"}
                </Button>
            </div>
        );
    }

    const confirmationCopy: Record<
        PendingAction["kind"],
        { title: string; body: string; confirmLabel: string; destructive: boolean }
    > = {
        ban: {
            title: "Ban this user?",
            body: "They will be blocked from signing in and accessing protected APIs until unbanned.",
            confirmLabel: "Ban user",
            destructive: true,
        },
        unban: {
            title: "Unban this user?",
            body: "Their access to sign in and use Phirivo will be restored immediately.",
            confirmLabel: "Unban user",
            destructive: false,
        },
        promote: {
            title: "Promote to approved seller?",
            body: "They will immediately gain access to the seller dashboard and can create listings.",
            confirmLabel: "Promote seller",
            destructive: false,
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

    const pendingCopy = pendingAction
        ? confirmationCopy[pendingAction.kind]
        : null;
    const PendingIcon = pendingAction
        ? ACTION_ICONS[pendingAction.kind]
        : null;

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Manage users"
                    description="Search accounts, manage roles, and moderate access across Phirivo."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={usersQuery.isFetching}
                        onClick={() => void usersQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                usersQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        nativeButton={false}
                        size="sm"
                        variant="accent"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/admin/sellers" />}
                    >
                        <ShieldCheck aria-hidden="true" />
                        Review sellers
                    </Button>
                </DashboardPageHeader>

                {usersQuery.isLoading ? (
                    <AdminUsersSkeleton />
                ) : usersQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load users
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={usersQuery.isFetching}
                                onClick={() => void usersQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        usersQuery.isFetching && "animate-spin",
                                    )}
                                />
                                Try again
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <section
                            aria-label="User summary"
                            className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
                        >
                            {summaryCards.map(({ key, ...card }, index) => (
                                <Reveal
                                    key={key}
                                    delay={index * 0.04}
                                    className="min-w-0"
                                >
                                    <SummaryCard {...card} />
                                </Reveal>
                            ))}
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
                                                placeholder="Search by name, email, shop, or phone..."
                                                aria-label="Search users"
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

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 lg:flex-row lg:items-center lg:justify-between">
                                        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Role
                                                </span>
                                                {ROLE_FILTERS.map((item) => {
                                                    const isActive =
                                                        roleFilter ===
                                                        item.value;
                                                    return (
                                                        <button
                                                            key={item.value}
                                                            type="button"
                                                            aria-pressed={
                                                                isActive
                                                            }
                                                            onClick={() =>
                                                                setRoleFilter(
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
                                                                        : "bg-muted text-muted-foreground",
                                                                )}
                                                            >
                                                                {
                                                                    roleCounts[
                                                                        item
                                                                            .value
                                                                    ]
                                                                }
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Status
                                                </span>
                                                {STATUS_FILTERS.map(
                                                    (item) => {
                                                        const isActive =
                                                            statusFilter ===
                                                            item.value;
                                                        return (
                                                            <button
                                                                key={
                                                                    item.value
                                                                }
                                                                type="button"
                                                                aria-pressed={
                                                                    isActive
                                                                }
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
                                                                            : "bg-muted text-muted-foreground",
                                                                    )}
                                                                >
                                                                    {
                                                                        statusCounts[
                                                                            item
                                                                                .value
                                                                        ]
                                                                    }
                                                                </span>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>

                                        <p className="shrink-0 text-xs font-medium text-muted-foreground">
                                            Showing{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {filteredUsers.length}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {allUsers.length}
                                            </span>{" "}
                                            users
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredUsers.length === 0 ? (
                            <Reveal delay={0.28} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <Users
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {allUsers.length === 0
                                            ? "No users yet"
                                            : "No matching users"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {allUsers.length === 0
                                            ? "Registered accounts will appear here."
                                            : "Try adjusting your search or filter pills."}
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
                            <Reveal delay={0.28} className="min-w-0 space-y-3">
                                {/* Desktop table */}
                                <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Registered Phirivo users with
                                                role, moderation status, join
                                                date, and available actions.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        User
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Role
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
                                                        Joined
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3 text-right"
                                                    >
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {filteredUsers.map((user) => {
                                                    const isSelf =
                                                        Boolean(
                                                            currentUser?.id,
                                                        ) &&
                                                        currentUser?.id ===
                                                            user._id;
                                                    const meta =
                                                        userMeta(user);
                                                    return (
                                                        <tr
                                                            key={user._id}
                                                            onClick={() =>
                                                                sidebar.openWith(
                                                                    user._id,
                                                                )
                                                            }
                                                            className={cn(
                                                                "cursor-pointer transition-colors hover:bg-muted/30",
                                                                isSelf &&
                                                                    "bg-primary/[0.025]",
                                                            )}
                                                        >
                                                            <td className="px-4 py-3">
                                                                <div className="flex min-w-0 items-center gap-3">
                                                                    <UserAvatar
                                                                        user={
                                                                            user
                                                                        }
                                                                        className="size-10"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <p className="truncate font-semibold text-foreground">
                                                                                {user.name ||
                                                                                    "Unnamed user"}
                                                                            </p>
                                                                            {isSelf && (
                                                                                <Badge
                                                                                    variant="outline"
                                                                                    className="h-5 px-1.5 text-[10px]"
                                                                                >
                                                                                    You
                                                                                </Badge>
                                                                            )}
                                                                        </div>
                                                                        <p className="truncate text-xs text-muted-foreground">
                                                                            {user.email ||
                                                                                "No email"}
                                                                        </p>
                                                                        {meta && (
                                                                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                                                {
                                                                                    meta
                                                                                }
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3">
                                                                <RoleBadge
                                                                    role={
                                                                        user.role
                                                                    }
                                                                />
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3">
                                                                <UserStatusBadges
                                                                    user={user}
                                                                />
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <CalendarDays
                                                                        aria-hidden="true"
                                                                        className="size-3.5"
                                                                    />
                                                                    {formatJoined(
                                                                        user.createdAt,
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
                                                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-8 rounded-lg"
                                                                        onClick={() =>
                                                                            sidebar.openWith(
                                                                                user._id,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Eye
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                        Details
                                                                    </Button>
                                                                    {renderActions(
                                                                        user,
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>

                                {/* Mobile cards */}
                                <div className="grid gap-3 md:hidden">
                                    {filteredUsers.map((user) => {
                                        const isSelf =
                                            Boolean(currentUser?.id) &&
                                            currentUser?.id === user._id;
                                        const meta = userMeta(user);
                                        return (
                                            <Card
                                                key={user._id}
                                                className={cn(
                                                    "rounded-2xl shadow-xs",
                                                    isSelf &&
                                                        "ring-primary/20",
                                                )}
                                            >
                                                <CardContent className="space-y-3">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <UserAvatar
                                                                user={user}
                                                                className="size-11"
                                                            />
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-1.5">
                                                                    <p className="truncate font-display text-sm font-semibold">
                                                                        {user.name ||
                                                                            "Unnamed user"}
                                                                    </p>
                                                                    {isSelf && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className="h-5 px-1.5 text-[10px]"
                                                                        >
                                                                            You
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <p className="truncate text-xs text-muted-foreground">
                                                                    {user.email ||
                                                                        "No email"}
                                                                </p>
                                                                {meta && (
                                                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                                        {
                                                                            meta
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <RoleBadge
                                                            role={user.role}
                                                        />
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                        <UserStatusBadges
                                                            user={user}
                                                        />
                                                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                                            <CalendarDays
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            Joined{" "}
                                                            {formatJoined(
                                                                user.createdAt,
                                                            )}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-2 border-t border-border pt-3">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-9 w-full rounded-xl"
                                                            onClick={() =>
                                                                sidebar.openWith(
                                                                    user._id,
                                                                )
                                                            }
                                                        >
                                                            <Eye
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            View details
                                                        </Button>
                                                        {renderActions(
                                                            user,
                                                            true,
                                                        )}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* User Details Sidebar */}
                <SidebarPanel
                    open={sidebar.open}
                    onOpenChange={sidebar.handleOpenChange}
                    onOpenChangeComplete={sidebar.handleOpenChangeComplete}
                    title="User details"
                    description="Account profile, contact information, and moderation actions."
                    icon={<UserCheck aria-hidden="true" className="size-5" />}
                    closeLabel="Close user details"
                    footer={
                        selectedUser ? (
                            <div className="space-y-2.5">
                                {selectedUserIsSelf ? (
                                    <p className="flex items-center justify-center gap-1.5 text-center text-xs leading-5 text-muted-foreground">
                                        <Shield
                                            aria-hidden="true"
                                            className="size-3.5 shrink-0"
                                        />
                                        This is your own admin account.
                                        Moderation actions are disabled.
                                    </p>
                                ) : (
                                    <>
                                        <p className="text-center text-[11px] leading-4 text-muted-foreground">
                                            Changes apply immediately after
                                            confirmation.
                                        </p>
                                        {renderActions(selectedUser, true)}
                                    </>
                                )}
                            </div>
                        ) : undefined
                    }
                >
                    {selectedUser && (
                        <>
                            <Card className="rounded-2xl py-0 shadow-xs">
                                <CardContent className="p-4">
                                    <div className="flex items-start gap-3">
                                        <UserAvatar
                                            user={selectedUser}
                                            className="size-14"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <h2 className="truncate font-display text-lg font-bold text-foreground">
                                                    {selectedUser.name ||
                                                        "Unnamed user"}
                                                </h2>
                                                {selectedUserIsSelf && (
                                                    <Badge
                                                        variant="outline"
                                                        className="h-5 px-1.5 text-[10px]"
                                                    >
                                                        You
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {selectedUser.email ||
                                                    "No email"}
                                            </p>
                                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                                <RoleBadge
                                                    role={selectedUser.role}
                                                />
                                                <UserStatusBadges
                                                    user={selectedUser}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <section className="space-y-2">
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    Contact &amp; business
                                </h3>
                                <Card className="rounded-2xl py-0 shadow-xs">
                                    <CardContent className="p-4">
                                        <CopyableValueRow
                                            label="Email"
                                            value={selectedUser.email}
                                            mono={false}
                                        />
                                        <CopyableValueRow
                                            label="Phone"
                                            value={selectedUser.phone}
                                            mono={false}
                                        />
                                        <CopyableValueRow
                                            label="Business name"
                                            value={selectedUser.businessName}
                                            mono={false}
                                        />
                                    </CardContent>
                                </Card>
                            </section>

                            <section className="space-y-2">
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    Account
                                </h3>
                                <Card className="rounded-2xl py-0 shadow-xs">
                                    <CardContent className="p-4">
                                        <div className="flex items-center justify-between gap-3 text-xs">
                                            <span className="text-muted-foreground">
                                                Joined
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                                <CalendarDays
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                {formatJoined(
                                                    selectedUser.createdAt,
                                                )}
                                            </span>
                                        </div>
                                        <div className="mt-3 border-t border-border/70 pt-3">
                                            <CopyableValueRow
                                                label="User ID"
                                                value={selectedUser._id}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            </section>
                        </>
                    )}
                </SidebarPanel>

                {/* Confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingAction)}
                    onOpenChange={(open) => {
                        if (!open && !actionMutation.isPending) {
                            setPendingAction(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingAction &&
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
                                            <UserAvatar
                                                user={pendingAction.user}
                                                className="size-9"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-foreground">
                                                    {pendingAction.user.name ||
                                                        "Unnamed user"}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {pendingAction.user.email ||
                                                        "No email"}
                                                </p>
                                            </div>
                                            <div className="ml-auto hidden shrink-0 sm:block">
                                                <RoleBadge
                                                    role={
                                                        pendingAction.user.role
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-10 rounded-xl"
                                                disabled={
                                                    actionMutation.isPending
                                                }
                                                onClick={() =>
                                                    setPendingAction(null)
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
                                                    actionMutation.isPending
                                                }
                                                onClick={() =>
                                                    actionMutation.mutate(
                                                        pendingAction,
                                                    )
                                                }
                                            >
                                                {actionMutation.isPending ? (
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
                                                {actionMutation.isPending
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
