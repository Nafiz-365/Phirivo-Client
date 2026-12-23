"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Ban,
    CheckCircle2,
    RefreshCw,
    RotateCcw,
    Search,
    Shield,
    ShieldAlert,
    Store,
    UserCheck,
    Users,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export default function AdminUsersPage() {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(
        null,
    );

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

    const counts = useMemo(() => {
        let buyers = 0;
        let sellers = 0;
        let admins = 0;
        let banned = 0;
        for (const u of allUsers) {
            if (u.role === "admin") admins += 1;
            else if (u.role === "seller") sellers += 1;
            else buyers += 1;
            if (u.isBanned) banned += 1;
        }
        return { total: allUsers.length, buyers, sellers, admins, banned };
    }, [allUsers]);

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allUsers.filter((u) => {
            if (roleFilter !== "all" && (u.role || "user") !== roleFilter) {
                return false;
            }
            if (statusFilter === "banned" && !u.isBanned) return false;
            if (statusFilter === "suspended" && !isUserSuspended(u)) {
                return false;
            }
            if (
                statusFilter === "active" &&
                (u.isBanned || isUserSuspended(u))
            ) {
                return false;
            }
            if (q) {
                const hay = [u.name, u.email, u.businessName, u.phone]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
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

    function renderRoleBadge(role?: UserRole) {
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

    function renderStatusBadges(u: AdminUser) {
        const suspended = isUserSuspended(u);
        return (
            <div className="flex flex-wrap items-center gap-1.5">
                {u.isBanned ? (
                    <Badge variant="destructive" className="gap-1">
                        <Ban aria-hidden="true" className="size-3" />
                        Banned
                    </Badge>
                ) : suspended ? (
                    <Badge
                        variant="outline"
                        className="gap-1 border-destructive/40 text-destructive"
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

                {u.role === "seller" &&
                    u.sellerStatus &&
                    u.sellerStatus !== "suspended" && (
                        <Badge variant="outline" className="capitalize">
                            {u.sellerStatus}
                        </Badge>
                    )}
            </div>
        );
    }

    function renderActions(u: AdminUser, compact = false) {
        const isSelf =
            Boolean(currentUser?.id) && currentUser?.id === u._id;
        if (isSelf) {
            return (
                <span className="text-xs font-medium text-muted-foreground">
                    Current admin
                </span>
            );
        }

        const suspended = isUserSuspended(u);
        const btnClass = compact ? "flex-1 rounded-lg" : "rounded-lg";

        return (
            <div
                className={cn(
                    "flex flex-wrap items-center gap-1.5",
                    compact && "w-full",
                )}
            >
                {u.role === "user" && !u.isBanned && (
                    <Button
                        size="sm"
                        variant="outline"
                        className={btnClass}
                        disabled={actionMutation.isPending}
                        onClick={() => setPendingAction({ user: u, kind: "promote" })}
                    >
                        <UserCheck aria-hidden="true" className="size-3.5" />
                        Promote
                    </Button>
                )}

                {u.role === "seller" && (
                    <Button
                        size="sm"
                        variant="outline"
                        className={btnClass}
                        disabled={actionMutation.isPending}
                        onClick={() =>
                            setPendingAction({
                                user: u,
                                kind: suspended ? "unsuspend" : "suspend",
                            })
                        }
                    >
                        {suspended ? "Unsuspend" : "Suspend"}
                    </Button>
                )}

                <Button
                    size="sm"
                    variant={u.isBanned ? "outline" : "destructive"}
                    className={btnClass}
                    disabled={actionMutation.isPending}
                    onClick={() =>
                        setPendingAction({
                            user: u,
                            kind: u.isBanned ? "unban" : "ban",
                        })
                    }
                >
                    <Ban aria-hidden="true" className="size-3.5" />
                    {u.isBanned ? "Unban" : "Ban"}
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

    const summaryCards = [
        { label: "Total users", value: counts.total, icon: Users },
        { label: "Buyers", value: counts.buyers, icon: UserCheck },
        { label: "Sellers", value: counts.sellers, icon: Store },
        { label: "Admins", value: counts.admins, icon: Shield },
        { label: "Banned", value: counts.banned, icon: Ban },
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
                            Manage Users
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Search, filter, promote sellers, and moderate
                            marketplace accounts.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl sm:w-auto"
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
                </motion.div>

                {/* Summary stats */}
                <section
                    aria-label="User summary"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <div
                            key={label}
                            className="rounded-2xl border border-border bg-card p-4 shadow-xs"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {label}
                                </span>
                                <Icon
                                    aria-hidden="true"
                                    className="size-4 text-primary/70"
                                />
                            </div>
                            <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                                {usersQuery.isLoading ? "—" : value}
                            </p>
                        </div>
                    ))}
                </section>

                {/* Filter toolbar */}
                <section
                    aria-label="Filter users"
                    className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                        <div className="relative flex-1">
                            <Search
                                aria-hidden="true"
                                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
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
                                    <X aria-hidden="true" className="size-3.5" />
                                </button>
                            )}
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value as StatusFilter)
                            }
                            aria-label="Filter by status"
                            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                        >
                            {STATUS_FILTERS.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>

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
                            {ROLE_FILTERS.map((item) => {
                                const isActive = roleFilter === item.value;
                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() => setRoleFilter(item.value)}
                                        className={cn(
                                            "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                                            isActive
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                        )}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        <p className="text-xs font-medium text-muted-foreground">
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
                </section>

                {/* Users list */}
                {usersQuery.isLoading ? (
                    <div className="space-y-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-16 w-full rounded-2xl"
                            />
                        ))}
                    </div>
                ) : usersQuery.isError ? (
                    <div
                        role="alert"
                        className="rounded-2xl border border-destructive/25 bg-destructive/5 p-6 text-sm text-destructive"
                    >
                        Could not load users. Click Refresh to try again.
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
                        <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                            <Users aria-hidden="true" className="size-5" />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-semibold">
                            No matching users
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Try adjusting your search or filter pills.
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
                    </div>
                ) : (
                    <>
                        {/* Desktop table */}
                        <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-xs md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            <th className="px-4 py-3">User</th>
                                            <th className="px-4 py-3">Role</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Joined</th>
                                            <th className="px-4 py-3 text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredUsers.map((u) => (
                                            <tr
                                                key={u._id}
                                                className="transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <Avatar className="size-9 shrink-0">
                                                            {u.image && (
                                                                <AvatarImage
                                                                    src={u.image}
                                                                    alt=""
                                                                />
                                                            )}
                                                            <AvatarFallback>
                                                                {getInitials(
                                                                    u.name,
                                                                    u.email,
                                                                )}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="min-w-0">
                                                            <p className="truncate font-semibold text-foreground">
                                                                {u.name ||
                                                                    "Unnamed user"}
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {u.email || "—"}
                                                                {u.businessName
                                                                    ? ` · ${u.businessName}`
                                                                    : ""}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {renderRoleBadge(u.role)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {renderStatusBadges(u)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                    {formatJoined(u.createdAt)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end">
                                                        {renderActions(u)}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile cards */}
                        <div className="grid gap-3 md:hidden">
                            {filteredUsers.map((u) => (
                                <article
                                    key={u._id}
                                    className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <Avatar className="size-10 shrink-0">
                                                {u.image && (
                                                    <AvatarImage
                                                        src={u.image}
                                                        alt=""
                                                    />
                                                )}
                                                <AvatarFallback>
                                                    {getInitials(
                                                        u.name,
                                                        u.email,
                                                    )}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <p className="truncate font-display text-sm font-semibold">
                                                    {u.name || "Unnamed user"}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {u.email || "—"}
                                                </p>
                                            </div>
                                        </div>
                                        {renderRoleBadge(u.role)}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                        {renderStatusBadges(u)}
                                        <span>
                                            Joined {formatJoined(u.createdAt)}
                                        </span>
                                    </div>

                                    <div className="border-t border-border pt-3">
                                        {renderActions(u, true)}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}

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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingAction && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        {confirmationCopy[pendingAction.kind].title}
                                    </DialogPrimitive.Title>
                                    <p className="mt-1.5 text-sm font-medium text-foreground">
                                        {pendingAction.user.name ||
                                            pendingAction.user.email}
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        {confirmationCopy[pendingAction.kind].body}
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
                                            disabled={actionMutation.isPending}
                                            onClick={() => setPendingAction(null)}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={
                                                confirmationCopy[pendingAction.kind]
                                                    .destructive
                                                    ? "destructive"
                                                    : "default"
                                            }
                                            className="rounded-xl"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate(
                                                    pendingAction,
                                                )
                                            }
                                        >
                                            {actionMutation.isPending
                                                ? "Updating..."
                                                : confirmationCopy[
                                                      pendingAction.kind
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
