"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
    AlertTriangle,
    ArrowRight,
    Bell,
    BellOff,
    Check,
    CheckCheck,
    CreditCard,
    Inbox,
    Info,
    Loader2,
    MoreHorizontal,
    Package,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Star,
    Trash2,
    type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationsContext";
import { SidebarPanel } from "@/components/dashboard/SidebarPanel";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuPortal,
    DropdownMenuPositioner,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";
import {
    NOTIFICATION_CATEGORIES,
    NOTIFICATION_CATEGORY_LABELS,
    flattenNotificationPages,
    notificationKeys,
    type NotificationCategory,
    type NotificationCategoryFilter,
    type NotificationFilter,
    type NotificationInfiniteData,
    type NotificationItem,
    type NotificationListResponse,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { useNotificationActions } from "./useNotificationActions";

const CATEGORY_META: Record<
    NotificationCategory,
    { icon: LucideIcon; iconClass: string; bgClass: string }
> = {
    orders: {
        icon: ShoppingBag,
        iconClass: "text-primary",
        bgClass: "bg-primary/10",
    },
    payments: {
        icon: CreditCard,
        iconClass: "text-accent-foreground",
        bgClass: "bg-accent/15",
    },
    listings: {
        icon: Package,
        iconClass: "text-secondary-foreground",
        bgClass: "bg-secondary",
    },
    account: {
        icon: ShieldCheck,
        iconClass: "text-primary",
        bgClass: "bg-primary/10",
    },
    reviews: {
        icon: Star,
        iconClass: "text-accent-foreground",
        bgClass: "bg-accent/15",
    },
    system: {
        icon: Info,
        iconClass: "text-muted-foreground",
        bgClass: "bg-muted",
    },
};

const CATEGORY_FILTER_OPTIONS: Array<{
    value: NotificationCategoryFilter;
    label: string;
}> = [
    { value: "all", label: "All categories" },
    ...NOTIFICATION_CATEGORIES.map((category) => ({
        value: category as NotificationCategoryFilter,
        label: NOTIFICATION_CATEGORY_LABELS[category],
    })),
];

type DateGroupLabel = "Today" | "Yesterday" | "Earlier";

const DATE_GROUP_ORDER: DateGroupLabel[] = [
    "Today",
    "Yesterday",
    "Earlier",
];

function startOfDay(date: Date) {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
    ).getTime();
}

function getDateGroup(iso: string): DateGroupLabel {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Earlier";
    const now = new Date();
    const diffDays = Math.round(
        (startOfDay(now) - startOfDay(date)) / 86_400_000,
    );
    if (diffDays <= 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return "Earlier";
}

function formatRelativeTime(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const diffMs = Date.now() - date.getTime();
    if (diffMs < 60_000) return "Just now";
    const minutes = Math.floor(diffMs / 60_000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    const now = new Date();
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    });
}

function formatFullDate(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return undefined;
    return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function safeNotificationHref(link: string | null) {
    if (link && link.startsWith("/") && !link.startsWith("//")) {
        return link;
    }
    return "/dashboard";
}

function NotificationThumbnail({
    notification,
}: {
    notification: NotificationItem;
}) {
    const [imageFailed, setImageFailed] = useState(false);
    const meta = CATEGORY_META[notification.category] ?? CATEGORY_META.system;
    const Icon = meta.icon;
    const imageUrl =
        !imageFailed && notification.image?.url
            ? notification.image.url
            : null;

    return (
        <span
            className={cn(
                "relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl ring-1 ring-border/70",
                meta.bgClass,
                meta.iconClass,
            )}
        >
            {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={imageUrl}
                    alt={notification.image?.alt || ""}
                    loading="lazy"
                    decoding="async"
                    onError={() => setImageFailed(true)}
                    className="size-full object-cover"
                />
            ) : (
                <Icon aria-hidden="true" className="size-5" />
            )}
        </span>
    );
}

function NotificationCard({
    notification,
    busy,
    onNavigate,
    onToggleRead,
    onDelete,
}: {
    notification: NotificationItem;
    busy: boolean;
    onNavigate: (notification: NotificationItem) => void;
    onToggleRead: (notification: NotificationItem) => void;
    onDelete: (notification: NotificationItem) => void;
}) {
    const href = safeNotificationHref(notification.link);
    const categoryLabel =
        NOTIFICATION_CATEGORY_LABELS[notification.category] ?? "System";

    return (
        <article
            className={cn(
                "group relative flex items-stretch rounded-2xl border shadow-xs transition-colors",
                notification.isRead
                    ? "border-border bg-card hover:border-primary/25"
                    : "border-primary/20 bg-primary/[0.035] hover:bg-primary/[0.055]",
            )}
        >
            <Link
                href={href}
                onClick={() => onNavigate(notification)}
                className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl p-3.5 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
                <NotificationThumbnail notification={notification} />
                <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                        <span
                            className={cn(
                                "line-clamp-2 text-sm leading-snug",
                                notification.isRead
                                    ? "font-medium text-foreground/90"
                                    : "font-semibold text-foreground",
                            )}
                        >
                            {notification.title}
                        </span>
                        {!notification.isRead && (
                            <span
                                aria-label="Unread"
                                className="mt-1 size-2 shrink-0 rounded-full bg-accent"
                            />
                        )}
                    </span>
                    {notification.message && (
                        <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted-foreground">
                            {notification.message}
                        </span>
                    )}
                    <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground/70">
                            {categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time
                            dateTime={notification.createdAt}
                            title={formatFullDate(notification.createdAt)}
                        >
                            {formatRelativeTime(notification.createdAt)}
                        </time>
                    </span>
                    {notification.actionLabel && notification.link && (
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            {notification.actionLabel}
                            <ArrowRight
                                aria-hidden="true"
                                className="size-3"
                            />
                        </span>
                    )}
                </span>
            </Link>

            <div className="flex shrink-0 items-start p-2 pl-0.5">
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for notification: ${notification.title}`}
                                className="size-8 rounded-lg text-muted-foreground"
                            >
                                <MoreHorizontal aria-hidden="true" />
                            </Button>
                        }
                    />
                    <DropdownMenuPortal>
                        <DropdownMenuPositioner
                            align="end"
                            sideOffset={4}
                            className="z-[100]"
                        >
                            <DropdownMenuContent className="z-[100] min-w-44">
                                <DropdownMenuItem
                                    disabled={busy}
                                    onClick={() => onToggleRead(notification)}
                                >
                                    <Check
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                    {notification.isRead
                                        ? "Mark as unread"
                                        : "Mark as read"}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    disabled={busy}
                                    onClick={() => onDelete(notification)}
                                    className="text-destructive data-highlighted:bg-destructive/10"
                                >
                                    <Trash2
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                    Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenuPositioner>
                    </DropdownMenuPortal>
                </DropdownMenu>
            </div>
        </article>
    );
}

function NotificationListSkeleton() {
    return (
        <div
            className="space-y-2.5"
            aria-label="Loading notifications"
            aria-busy="true"
        >
            {Array.from({ length: 4 }).map((_, index) => (
                <div
                    key={index}
                    className="flex gap-3 rounded-2xl border border-border bg-card p-3.5"
                >
                    <Skeleton className="size-14 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function NotificationCenter({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { user } = useAuth();
    const { counts, isConnected } = useNotifications();
    const userId = user?.id ?? null;
    const queryClient = useQueryClient();
    const [filter, setFilter] = useState<NotificationFilter>("all");
    const [category, setCategory] =
        useState<NotificationCategoryFilter>("all");
    const actions = useNotificationActions();

    const listQuery = useInfiniteQuery<
        NotificationListResponse,
        Error,
        NotificationInfiniteData,
        readonly unknown[],
        string | null
    >({
        queryKey: notificationKeys.list(userId ?? "", filter, category) as unknown as readonly unknown[],
        queryFn: async ({ pageParam }) => {
            const params = new URLSearchParams({
                limit: "20",
                filter,
            });
            if (category !== "all") params.set("category", category);
            if (pageParam) params.set("cursor", pageParam);
            const data = await bffGet<NotificationListResponse>(
                `/users/notifications?${params.toString()}`,
            );
            if (userId && data.counts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    data.counts,
                );
            }
            return data;
        },
        initialPageParam: null,
        getNextPageParam: (lastPage) =>
            lastPage.hasMore && lastPage.nextCursor
                ? lastPage.nextCursor
                : undefined,
        enabled: Boolean(userId && open),
        staleTime: 0,
        refetchInterval: isConnected ? false : 15_000,
    });

    const notifications = useMemo(
        () => flattenNotificationPages(listQuery.data),
        [listQuery.data],
    );

    const groups = useMemo(() => {
        const buckets = new Map<DateGroupLabel, NotificationItem[]>();
        for (const notification of notifications) {
            const label = getDateGroup(notification.createdAt);
            const bucket = buckets.get(label);
            if (bucket) bucket.push(notification);
            else buckets.set(label, [notification]);
        }
        return DATE_GROUP_ORDER.map((label) => ({
            label,
            notifications: buckets.get(label) ?? [],
        })).filter((group) => group.notifications.length > 0);
    }, [notifications]);

    const hasAnyFilter = filter !== "all" || category !== "all";

    function clearFilters() {
        setFilter("all");
        setCategory("all");
    }

    function handleNavigate(notification: NotificationItem) {
        if (!notification.isRead) {
            actions.markRead.mutate({ notification, isRead: true });
        }
        onOpenChange(false);
    }

    function handleToggleRead(notification: NotificationItem) {
        actions.markRead.mutate({
            notification,
            isRead: !notification.isRead,
        });
    }

    function handleDelete(notification: NotificationItem) {
        actions.remove.mutate(notification);
    }

    const actionsBusy =
        actions.markRead.isPending ||
        actions.remove.isPending ||
        actions.markAllRead.isPending;

    let listContent: ReactNode;
    if (listQuery.isLoading) {
        listContent = <NotificationListSkeleton />;
    } else if (listQuery.isError) {
        listContent = (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-3 font-display text-base font-semibold">
                    Couldn&apos;t load notifications
                </p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                    {listQuery.error instanceof Error
                        ? listQuery.error.message
                        : "Something went wrong. Try again."}
                </p>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4 h-9 rounded-xl"
                    disabled={listQuery.isFetching}
                    onClick={() => void listQuery.refetch()}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={cn(
                            "size-3.5",
                            listQuery.isFetching && "animate-spin",
                        )}
                    />
                    Try again
                </Button>
            </div>
        );
    } else if (notifications.length === 0) {
        const EmptyIcon = hasAnyFilter ? Inbox : BellOff;
        const emptyTitle =
            filter === "unread" && category === "all"
                ? "No unread notifications"
                : hasAnyFilter
                  ? "No matching notifications"
                  : "No notifications yet";
        const emptyDescription =
            filter === "unread" && category === "all"
                ? "You're all caught up. New updates will appear here."
                : category !== "all"
                  ? filter === "unread"
                      ? `No unread updates in ${NOTIFICATION_CATEGORY_LABELS[category]} right now.`
                      : `No updates in ${NOTIFICATION_CATEGORY_LABELS[category]} yet.`
                  : "Order updates, payment receipts, listing decisions, and account alerts will appear here.";
        listContent = (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                    <EmptyIcon aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-3 font-display text-base font-semibold">
                    {emptyTitle}
                </p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                    {emptyDescription}
                </p>
                {hasAnyFilter && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-4 h-9 rounded-xl"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </Button>
                )}
            </div>
        );
    } else {
        listContent = (
            <div className="space-y-5">
                {groups.map((group) => (
                    <section
                        key={group.label}
                        aria-label={group.label}
                    >
                        <div className="mb-2 flex items-center gap-2">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                {group.label}
                            </h3>
                            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                                {group.notifications.length}
                            </span>
                        </div>
                        <div className="space-y-2.5">
                            {group.notifications.map((notification) => (
                                <NotificationCard
                                    key={notification._id}
                                    notification={notification}
                                    busy={actionsBusy}
                                    onNavigate={handleNavigate}
                                    onToggleRead={handleToggleRead}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </div>
                    </section>
                ))}

                {listQuery.hasNextPage && (
                    <div className="flex justify-center pt-1">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-10 rounded-xl"
                            disabled={listQuery.isFetchingNextPage}
                            onClick={() => void listQuery.fetchNextPage()}
                        >
                            {listQuery.isFetchingNextPage && (
                                <Loader2
                                    aria-hidden="true"
                                    className="size-4 animate-spin"
                                />
                            )}
                            {listQuery.isFetchingNextPage
                                ? "Loading..."
                                : "Load more"}
                        </Button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <SidebarPanel
            open={open}
            onOpenChange={onOpenChange}
            title="Notifications"
            description="Orders, payments, listings, and account updates."
            icon={<Bell aria-hidden="true" className="size-5" />}
            width="wide"
            closeLabel="Close notifications"
            footer={
                <Button
                    type="button"
                    variant="outline"
                    className="h-10 w-full rounded-xl"
                    disabled={
                        counts.unread === 0 ||
                        actions.markAllRead.isPending
                    }
                    onClick={() => actions.markAllRead.mutate()}
                >
                    {actions.markAllRead.isPending ? (
                        <Loader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                        />
                    ) : (
                        <CheckCheck aria-hidden="true" className="size-4" />
                    )}
                    Mark all as read
                </Button>
            }
        >
            <div
                className="flex rounded-xl border border-border bg-card p-1"
                role="group"
                aria-label="Filter notifications by read state"
            >
                {(
                    [
                        { value: "all", label: "All" },
                        { value: "unread", label: "Unread" },
                    ] as const
                ).map((option) => {
                    const isActive = filter === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setFilter(option.value)}
                            className={cn(
                                "inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                            )}
                        >
                            {option.label}
                            {option.value === "unread" &&
                                counts.unread > 0 && (
                                    <span
                                        className={cn(
                                            "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                                            isActive
                                                ? "bg-primary-foreground/20 text-primary-foreground"
                                                : "bg-accent/20 text-accent-foreground",
                                        )}
                                    >
                                        {counts.unread > 99
                                            ? "99+"
                                            : counts.unread}
                                    </span>
                                )}
                        </button>
                    );
                })}
            </div>

            <div
                className="hide-scrollbar flex gap-2 overflow-x-auto pb-1"
                role="group"
                aria-label="Filter notifications by category"
            >
                {CATEGORY_FILTER_OPTIONS.map((option) => {
                    const isActive = category === option.value;
                    const meta =
                        option.value === "all"
                            ? null
                            : CATEGORY_META[option.value];
                    const Icon = meta?.icon;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setCategory(option.value)}
                            className={cn(
                                "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                isActive
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                            )}
                        >
                            {Icon && (
                                <Icon
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            )}
                            {option.label}
                        </button>
                    );
                })}
            </div>

            {listContent}
        </SidebarPanel>
    );
}
