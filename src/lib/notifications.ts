import type { InfiniteData, QueryClient } from "@tanstack/react-query";

export type NotificationCategory =
    | "orders"
    | "payments"
    | "listings"
    | "account"
    | "reviews"
    | "system";

export type NotificationPriority = "low" | "normal" | "high";
export type NotificationFilter = "all" | "unread";
export type NotificationCategoryFilter = NotificationCategory | "all";

export interface NotificationImage {
    url: string;
    alt: string;
}

export interface NotificationItem {
    _id: string;
    type: string;
    category: NotificationCategory;
    priority: NotificationPriority;
    title: string;
    message: string;
    image: NotificationImage | null;
    link: string | null;
    actionLabel: string | null;
    metadata: Record<string, unknown>;
    isRead: boolean;
    readAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface NotificationCounts {
    all: number;
    unread: number;
    categories: Record<NotificationCategory, number>;
}

export interface NotificationListResponse {
    notifications: NotificationItem[];
    nextCursor: string | null;
    hasMore: boolean;
    counts: NotificationCounts;
    unreadCount: number;
}

export type NotificationAction =
    | "created"
    | "updated"
    | "deleted"
    | "read-all";

export interface NotificationStreamEvent {
    action: NotificationAction;
    notification?: NotificationItem;
    notificationId?: string;
    counts?: NotificationCounts | null;
}

export interface NotificationMutationResponse {
    success?: boolean;
    notification?: NotificationItem;
    counts?: NotificationCounts | null;
    unreadCount?: number | null;
}

export type NotificationInfiniteData = InfiniteData<
    NotificationListResponse,
    string | null
>;

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
    "orders",
    "payments",
    "listings",
    "account",
    "reviews",
    "system",
];

export const NOTIFICATION_CATEGORY_LABELS: Record<
    NotificationCategory,
    string
> = {
    orders: "Orders",
    payments: "Payments",
    listings: "Listings",
    account: "Account",
    reviews: "Reviews",
    system: "System",
};

export function emptyNotificationCounts(): NotificationCounts {
    return {
        all: 0,
        unread: 0,
        categories: Object.fromEntries(
            NOTIFICATION_CATEGORIES.map((category) => [category, 0]),
        ) as Record<NotificationCategory, number>,
    };
}

export const notificationKeys = {
    root: ["notifications"] as const,
    user: (userId: string) => ["notifications", userId] as const,
    counts: (userId: string) =>
        ["notifications", userId, "counts"] as const,
    lists: (userId: string) => ["notifications", userId, "list"] as const,
    list: (
        userId: string,
        filter: NotificationFilter,
        category: NotificationCategoryFilter,
    ) => ["notifications", userId, "list", filter, category] as const,
};

function listFilterFromKey(queryKey: readonly unknown[]): {
    filter: NotificationFilter;
    category: NotificationCategoryFilter;
} {
    const filter: NotificationFilter =
        queryKey[3] === "unread" ? "unread" : "all";
    const rawCategory = queryKey[4];
    const category = NOTIFICATION_CATEGORIES.includes(
        rawCategory as NotificationCategory,
    )
        ? (rawCategory as NotificationCategory)
        : "all";
    return { filter, category };
}

function updateInfinitePages(
    data: NotificationInfiniteData,
    updater: (notifications: NotificationItem[]) => NotificationItem[],
): NotificationInfiniteData {
    let changed = false;
    const pages = data.pages.map((page) => {
        const nextNotifications = updater(page.notifications);
        if (nextNotifications === page.notifications) return page;
        changed = true;
        return { ...page, notifications: nextNotifications };
    });
    return changed ? { ...data, pages } : data;
}

function applyCreatedToList(
    data: NotificationInfiniteData,
    notification: NotificationItem,
    filter: NotificationFilter,
    category: NotificationCategoryFilter,
): NotificationInfiniteData {
    if (filter === "unread" && notification.isRead) return data;
    if (category !== "all" && notification.category !== category) return data;

    const exists = data.pages.some((page) =>
        page.notifications.some((item) => item._id === notification._id),
    );
    if (exists) {
        return applyUpdatedToList(data, notification, filter, category);
    }
    if (data.pages.length === 0) return data;

    const [first, ...rest] = data.pages;
    return {
        ...data,
        pages: [
            {
                ...first,
                notifications: [notification, ...first.notifications],
            },
            ...rest,
        ],
    };
}

function applyUpdatedToList(
    data: NotificationInfiniteData,
    notification: NotificationItem,
    filter: NotificationFilter,
    category: NotificationCategoryFilter,
): NotificationInfiniteData {
    if (category !== "all" && notification.category !== category) return data;

    let found = false;
    const updated = updateInfinitePages(data, (items) => {
        let changed = false;
        const next: NotificationItem[] = [];
        for (const item of items) {
            if (item._id !== notification._id) {
                next.push(item);
                continue;
            }
            found = true;
            changed = true;
            if (!(filter === "unread" && notification.isRead)) {
                next.push(notification);
            }
        }
        return changed ? next : items;
    });

    if (
        found ||
        filter !== "unread" ||
        notification.isRead ||
        updated.pages.length === 0
    ) {
        return updated;
    }

    const [first, ...rest] = updated.pages;
    return {
        ...updated,
        pages: [
            {
                ...first,
                notifications: [notification, ...first.notifications],
            },
            ...rest,
        ],
    };
}

function applyDeletedToList(
    data: NotificationInfiniteData,
    notificationId: string,
): NotificationInfiniteData {
    return updateInfinitePages(data, (items) => {
        const next = items.filter((item) => item._id !== notificationId);
        return next.length === items.length ? items : next;
    });
}

function applyReadAllToList(
    data: NotificationInfiniteData,
    filter: NotificationFilter,
): NotificationInfiniteData {
    if (filter === "unread") {
        const hasUnread = data.pages.some((page) =>
            page.notifications.some((item) => !item.isRead),
        );
        if (!hasUnread) return data;
        return {
            ...data,
            pages: data.pages.map((page) => ({
                ...page,
                notifications: [],
                hasMore: false,
                nextCursor: null,
            })),
        };
    }

    const now = new Date().toISOString();
    return updateInfinitePages(data, (items) => {
        let changed = false;
        const next = items.map((item) => {
            if (item.isRead) return item;
            changed = true;
            return {
                ...item,
                isRead: true,
                readAt: item.readAt ?? now,
                updatedAt: now,
            };
        });
        return changed ? next : items;
    });
}

export function mapNotificationLists(
    queryClient: QueryClient,
    userId: string,
    mapper: (
        data: NotificationInfiniteData,
        filter: NotificationFilter,
        category: NotificationCategoryFilter,
    ) => NotificationInfiniteData,
) {
    const queries = queryClient
        .getQueryCache()
        .findAll({ queryKey: notificationKeys.lists(userId) });

    for (const query of queries) {
        const data = query.state.data as NotificationInfiniteData | undefined;
        if (!data) continue;
        const { filter, category } = listFilterFromKey(query.queryKey);
        const next = mapper(data, filter, category);
        if (next !== data) {
            queryClient.setQueryData(query.queryKey, next);
        }
    }
}

export function applyNotificationEvent(
    queryClient: QueryClient,
    userId: string,
    event: NotificationStreamEvent,
) {
    if (event.counts) {
        queryClient.setQueryData(
            notificationKeys.counts(userId),
            event.counts,
        );
    } else {
        void queryClient.invalidateQueries({
            queryKey: notificationKeys.counts(userId),
        });
    }

    if (event.action === "created" && event.notification) {
        const notification = event.notification;
        mapNotificationLists(queryClient, userId, (data, filter, category) =>
            applyCreatedToList(data, notification, filter, category),
        );
        return;
    }

    if (event.action === "updated" && event.notification) {
        const notification = event.notification;
        mapNotificationLists(queryClient, userId, (data, filter, category) =>
            applyUpdatedToList(data, notification, filter, category),
        );
        return;
    }

    if (event.action === "deleted" && event.notificationId) {
        const notificationId = event.notificationId;
        mapNotificationLists(queryClient, userId, (data) =>
            applyDeletedToList(data, notificationId),
        );
        return;
    }

    if (event.action === "read-all") {
        mapNotificationLists(queryClient, userId, (data, filter) =>
            applyReadAllToList(data, filter),
        );
        return;
    }

    void queryClient.invalidateQueries({
        queryKey: notificationKeys.lists(userId),
    });
}

export function applyNotificationUpdated(
    queryClient: QueryClient,
    userId: string,
    notification: NotificationItem,
) {
    mapNotificationLists(queryClient, userId, (data, filter, category) =>
        applyUpdatedToList(data, notification, filter, category),
    );
}

export function applyNotificationDeleted(
    queryClient: QueryClient,
    userId: string,
    notificationId: string,
) {
    mapNotificationLists(queryClient, userId, (data) =>
        applyDeletedToList(data, notificationId),
    );
}

export function findNotificationInCache(
    queryClient: QueryClient,
    userId: string,
    notificationId: string,
): NotificationItem | null {
    const queries = queryClient
        .getQueryCache()
        .findAll({ queryKey: notificationKeys.lists(userId) });
    for (const query of queries) {
        const data = query.state.data as NotificationInfiniteData | undefined;
        if (!data) continue;
        for (const page of data.pages) {
            const found = page.notifications.find(
                (item) => item._id === notificationId,
            );
            if (found) return found;
        }
    }
    return null;
}

export function applyAllNotificationsRead(
    queryClient: QueryClient,
    userId: string,
) {
    mapNotificationLists(queryClient, userId, (data, filter) =>
        applyReadAllToList(data, filter),
    );
}

export function adjustNotificationCounts(
    counts: NotificationCounts,
    changes: {
        all?: number;
        unread?: number;
        category?: NotificationCategory;
        categoryDelta?: number;
    },
): NotificationCounts {
    const categories = { ...counts.categories };
    if (changes.category) {
        categories[changes.category] = Math.max(
            0,
            (categories[changes.category] ?? 0) +
                (changes.categoryDelta ?? 0),
        );
    }
    return {
        all: Math.max(0, counts.all + (changes.all ?? 0)),
        unread: Math.max(0, counts.unread + (changes.unread ?? 0)),
        categories,
    };
}

export function flattenNotificationPages(
    data: NotificationInfiniteData | undefined,
): NotificationItem[] {
    if (!data?.pages.length) return [];
    const seen = new Set<string>();
    const result: NotificationItem[] = [];
    for (const page of data.pages) {
        for (const item of page.notifications) {
            if (seen.has(item._id)) continue;
            seen.add(item._id);
            result.push(item);
        }
    }
    return result;
}
