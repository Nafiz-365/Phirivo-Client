"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { bffDelete, bffPatch } from "@/lib/server-api";
import {
    adjustNotificationCounts,
    applyAllNotificationsRead,
    applyNotificationDeleted,
    applyNotificationUpdated,
    findNotificationInCache,
    notificationKeys,
    type NotificationCounts,
    type NotificationItem,
    type NotificationMutationResponse,
} from "@/lib/notifications";

interface NotificationCacheSnapshot {
    counts: NotificationCounts | undefined;
    lists: Array<{ queryKey: readonly unknown[]; data: unknown }>;
}

function snapshotNotificationCache(
    queryClient: ReturnType<typeof useQueryClient>,
    userId: string,
): NotificationCacheSnapshot {
    const counts = queryClient.getQueryData<NotificationCounts>(
        notificationKeys.counts(userId),
    );
    const lists = queryClient
        .getQueryCache()
        .findAll({ queryKey: notificationKeys.lists(userId) })
        .map((query) => ({
            queryKey: query.queryKey,
            data: query.state.data,
        }));
    return { counts, lists };
}

function restoreNotificationCache(
    queryClient: ReturnType<typeof useQueryClient>,
    userId: string,
    snapshot: NotificationCacheSnapshot | undefined,
) {
    if (!snapshot) return;
    if (snapshot.counts) {
        queryClient.setQueryData(
            notificationKeys.counts(userId),
            snapshot.counts,
        );
    }
    for (const entry of snapshot.lists) {
        queryClient.setQueryData(entry.queryKey, entry.data);
    }
}

async function cancelNotificationQueries(
    queryClient: ReturnType<typeof useQueryClient>,
    userId: string,
) {
    await Promise.all([
        queryClient.cancelQueries({
            queryKey: notificationKeys.counts(userId),
        }),
        queryClient.cancelQueries({
            queryKey: notificationKeys.lists(userId),
        }),
    ]);
}

export function useNotificationActions() {
    const { user } = useAuth();
    const userId = user?.id ?? null;
    const queryClient = useQueryClient();

    const markReadMutation = useMutation({
        mutationFn: ({
            notification,
            isRead,
        }: {
            notification: NotificationItem;
            isRead: boolean;
        }) =>
            bffPatch<NotificationMutationResponse>(
                `/users/notifications/${notification._id}`,
                { isRead },
            ),
        onMutate: async ({ notification, isRead }) => {
            if (!userId) return undefined;
            await cancelNotificationQueries(queryClient, userId);
            const snapshot = snapshotNotificationCache(queryClient, userId);
            const existing =
                findNotificationInCache(
                    queryClient,
                    userId,
                    notification._id,
                ) ?? notification;
            if (existing.isRead === isRead) {
                return { snapshot, changed: false };
            }

            const now = new Date().toISOString();
            const optimistic: NotificationItem = {
                ...existing,
                isRead,
                readAt: isRead ? existing.readAt ?? now : null,
                updatedAt: now,
            };
            applyNotificationUpdated(queryClient, userId, optimistic);

            const currentCounts = queryClient.getQueryData<NotificationCounts>(
                notificationKeys.counts(userId),
            );
            if (currentCounts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    adjustNotificationCounts(currentCounts, {
                        unread: isRead ? -1 : 1,
                    }),
                );
            }
            return { snapshot, changed: true };
        },
        onSuccess: (data, _variables, context) => {
            if (!userId) return;
            if (data.counts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    data.counts,
                );
            }
            if (context?.changed) {
                if (data.notification) {
                    applyNotificationUpdated(
                        queryClient,
                        userId,
                        data.notification,
                    );
                } else {
                    void queryClient.invalidateQueries({
                        queryKey: notificationKeys.lists(userId),
                    });
                }
            }
            if (!data.counts) {
                void queryClient.invalidateQueries({
                    queryKey: notificationKeys.counts(userId),
                });
            }
        },
        onError: (error: Error, _variables, context) => {
            if (userId) {
                restoreNotificationCache(
                    queryClient,
                    userId,
                    context?.snapshot,
                );
            }
            toast.error(error.message);
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (notification: NotificationItem) =>
            bffDelete<NotificationMutationResponse>(
                `/users/notifications/${notification._id}`,
            ),
        onMutate: async (notification) => {
            if (!userId) return undefined;
            await cancelNotificationQueries(queryClient, userId);
            const snapshot = snapshotNotificationCache(queryClient, userId);
            const existing =
                findNotificationInCache(
                    queryClient,
                    userId,
                    notification._id,
                ) ?? notification;
            applyNotificationDeleted(
                queryClient,
                userId,
                notification._id,
            );
            const currentCounts = queryClient.getQueryData<NotificationCounts>(
                notificationKeys.counts(userId),
            );
            if (currentCounts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    adjustNotificationCounts(currentCounts, {
                        all: -1,
                        unread: existing.isRead ? 0 : -1,
                        category: existing.category,
                        categoryDelta: -1,
                    }),
                );
            }
            return { snapshot };
        },
        onSuccess: (data) => {
            if (!userId) return;
            if (data.counts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    data.counts,
                );
            } else {
                void queryClient.invalidateQueries({
                    queryKey: notificationKeys.counts(userId),
                });
            }
        },
        onError: (error: Error, _notification, context) => {
            if (userId) {
                restoreNotificationCache(
                    queryClient,
                    userId,
                    context?.snapshot,
                );
            }
            toast.error(error.message);
        },
    });

    const markAllReadMutation = useMutation({
        mutationFn: () =>
            bffPatch<NotificationMutationResponse>(
                "/users/notifications/read",
                {},
            ),
        onMutate: async () => {
            if (!userId) return undefined;
            await cancelNotificationQueries(queryClient, userId);
            const snapshot = snapshotNotificationCache(queryClient, userId);
            const currentCounts = queryClient.getQueryData<NotificationCounts>(
                notificationKeys.counts(userId),
            );
            if (currentCounts && currentCounts.unread > 0) {
                queryClient.setQueryData(notificationKeys.counts(userId), {
                    ...currentCounts,
                    unread: 0,
                });
            }
            applyAllNotificationsRead(queryClient, userId);
            return { snapshot };
        },
        onSuccess: (data) => {
            if (!userId) return;
            if (data.counts) {
                queryClient.setQueryData(
                    notificationKeys.counts(userId),
                    data.counts,
                );
            } else {
                void queryClient.invalidateQueries({
                    queryKey: notificationKeys.counts(userId),
                });
            }
        },
        onError: (error: Error, _variables, context) => {
            if (userId) {
                restoreNotificationCache(
                    queryClient,
                    userId,
                    context?.snapshot,
                );
            }
            toast.error(error.message);
        },
    });

    return {
        markRead: markReadMutation,
        remove: deleteMutation,
        markAllRead: markAllReadMutation,
    };
}
