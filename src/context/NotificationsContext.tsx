"use client";

import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { bffGet } from "@/lib/server-api";
import {
    applyNotificationEvent,
    emptyNotificationCounts,
    notificationKeys,
    type NotificationCounts,
    type NotificationStreamEvent,
} from "@/lib/notifications";

interface NotificationsContextValue {
    userId: string | null;
    isConnected: boolean;
    counts: NotificationCounts;
}

const NotificationsContext = createContext<NotificationsContextValue>({
    userId: null,
    isConnected: false,
    counts: emptyNotificationCounts(),
});

const OFFLINE_POLL_INTERVAL_MS = 15_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

async function fetchNotificationCounts(): Promise<NotificationCounts> {
    const data = await bffGet<{
        counts?: NotificationCounts | null;
        unreadCount?: number;
    }>("/users/notifications?limit=1");
    if (data.counts) return data.counts;
    const fallback = emptyNotificationCounts();
    return {
        ...fallback,
        unread:
            typeof data.unreadCount === "number"
                ? Math.max(0, data.unreadCount)
                : 0,
    };
}

function parseEventData<T>(event: Event): T | null {
    if (!("data" in event)) return null;
    const raw = (event as MessageEvent<string>).data;
    if (typeof raw !== "string" || !raw) return null;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return null;
    }
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const userId = user?.id ?? null;
    const queryClient = useQueryClient();
    const previousUserIdRef = useRef<string | null>(null);
    const [connection, setConnection] = useState<{
        userId: string | null;
        connected: boolean;
    }>({ userId: null, connected: false });

    const isConnected = Boolean(
        userId &&
            connection.userId === userId &&
            connection.connected,
    );

    useEffect(() => {
        const previousUserId = previousUserIdRef.current;
        if (previousUserId && previousUserId !== userId) {
            queryClient.removeQueries({
                queryKey: notificationKeys.user(previousUserId),
            });
        }
        if (!userId && previousUserId) {
            queryClient.removeQueries({
                queryKey: notificationKeys.root,
            });
        }
        previousUserIdRef.current = userId;
    }, [userId, queryClient]);

    const countsQuery = useQuery({
        queryKey: notificationKeys.counts(userId ?? "anonymous"),
        queryFn: fetchNotificationCounts,
        enabled: Boolean(userId),
        staleTime: 10_000,
        refetchInterval: (query) => {
            if (!userId) return false;
            if (!isConnected) return OFFLINE_POLL_INTERVAL_MS;
            return query.state.status === "error"
                ? OFFLINE_POLL_INTERVAL_MS
                : false;
        },
        refetchOnWindowFocus: true,
    });

    const counts = countsQuery.data ?? emptyNotificationCounts();

    useEffect(() => {
        if (!userId) return;

        let disposed = false;
        let source: EventSource | null = null;
        let retryTimer: number | null = null;
        let attempt = 0;
        let hasOpened = false;

        const clearRetry = () => {
            if (retryTimer !== null) {
                window.clearTimeout(retryTimer);
                retryTimer = null;
            }
        };

        const closeSource = () => {
            if (!source) return;
            source.close();
            source = null;
        };

        const refreshLists = () => {
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.lists(userId),
            });
        };

        const connect = () => {
            if (disposed || source) return;
            const nextSource = new EventSource(
                "/api/notifications/stream",
            );
            source = nextSource;

            nextSource.addEventListener("open", () => {
                if (disposed || source !== nextSource) return;
                if (hasOpened) {
                    refreshLists();
                    void queryClient.invalidateQueries({
                        queryKey: notificationKeys.counts(userId),
                    });
                }
                hasOpened = true;
                attempt = 0;
                setConnection({ userId, connected: true });
            });

            nextSource.addEventListener("sync", (event) => {
                if (disposed || source !== nextSource) return;
                const data = parseEventData<{
                    counts?: NotificationCounts | null;
                }>(event);
                if (data?.counts) {
                    queryClient.setQueryData(
                        notificationKeys.counts(userId),
                        data.counts,
                    );
                } else {
                    void queryClient.invalidateQueries({
                        queryKey: notificationKeys.counts(userId),
                    });
                }
            });

            nextSource.addEventListener("notification", (event) => {
                if (disposed || source !== nextSource) return;
                const data =
                    parseEventData<NotificationStreamEvent>(event);
                if (!data?.action) return;
                applyNotificationEvent(queryClient, userId, data);
                if (
                    data.action === "created" &&
                    data.notification?.priority === "high"
                ) {
                    toast(data.notification.title, {
                        description: data.notification.message,
                    });
                }
            });

            nextSource.addEventListener("error", () => {
                if (disposed || source !== nextSource) return;
                closeSource();
                setConnection({ userId, connected: false });
                const delay = Math.min(
                    MAX_RECONNECT_DELAY_MS,
                    2_000 * 2 ** Math.min(attempt, 4),
                );
                attempt += 1;
                clearRetry();
                retryTimer = window.setTimeout(() => {
                    retryTimer = null;
                    connect();
                }, delay);
            });
        };

        const handleOnline = () => {
            if (disposed) return;
            clearRetry();
            closeSource();
            attempt = 0;
            connect();
        };

        connect();
        window.addEventListener("online", handleOnline);

        return () => {
            disposed = true;
            window.removeEventListener("online", handleOnline);
            clearRetry();
            closeSource();
        };
    }, [userId, queryClient]);

    return (
        <NotificationsContext.Provider value={{ userId, isConnected, counts }}>
            {children}
        </NotificationsContext.Provider>
    );
}

export function useNotifications() {
    return useContext(NotificationsContext);
}
