"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationsContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NotificationCenter } from "./NotificationCenter";

export function NotificationBell({ className }: { className?: string }) {
    const { user, isAuthenticated } = useAuth();
    const { counts } = useNotifications();
    const [open, setOpen] = useState(false);

    if (!isAuthenticated || !user) return null;

    const unread = counts.unread;
    const badgeLabel =
        unread > 99 ? "99+" : unread > 0 ? String(unread) : null;

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                    unread > 0
                        ? `Open notifications, ${unread} unread`
                        : "Open notifications"
                }
                aria-haspopup="dialog"
                aria-expanded={open}
                className={cn(
                    "relative rounded-full text-muted-foreground transition-colors hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
                    className,
                )}
                onClick={() => setOpen(true)}
            >
                <Bell aria-hidden="true" className="size-[18px]" />
                {badgeLabel && (
                    <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-accent-foreground ring-2 ring-background"
                    >
                        {badgeLabel}
                    </span>
                )}
            </Button>
            <NotificationCenter open={open} onOpenChange={setOpen} />
        </>
    );
}
