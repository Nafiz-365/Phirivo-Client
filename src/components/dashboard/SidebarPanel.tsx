"use client";

import {
    useCallback,
    useState,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
} from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetPortal,
    SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type SidebarWidth = "default" | "wide" | "xl";

interface SidebarPanelProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    title: string;
    description: string;
    icon?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    width?: SidebarWidth;
    side?: "left" | "right";
    closeLabel?: string;
    closeDisabled?: boolean;
    contentClassName?: string;
}

function SidebarPanel({
    open,
    onOpenChange,
    onOpenChangeComplete,
    title,
    description,
    icon,
    children,
    footer,
    width = "default",
    side = "right",
    closeLabel = "Close sidebar",
    closeDisabled = false,
    contentClassName,
}: SidebarPanelProps) {
    return (
        <Sheet
            open={open}
            onOpenChange={onOpenChange}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <SheetPortal>
                <SheetBackdrop className="z-[70] bg-black/35 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
                <SheetContent
                    side={side}
                    className={cn(
                        "z-[75] flex h-dvh w-full max-w-full flex-col border-border bg-background p-0 shadow-2xl outline-none transition-transform duration-300 ease-out motion-reduce:transition-none",
                        side === "right"
                            ? "border-l data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full"
                            : "border-r data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full",
                        width === "xl"
                            ? "sm:w-[37rem]"
                            : width === "wide"
                              ? "sm:w-[34rem]"
                              : "sm:w-[30rem]",
                    )}
                >
                    <SheetHeader className="flex shrink-0 flex-row items-start justify-between gap-3 border-b border-border bg-card px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
                        <div className="flex min-w-0 items-start gap-3">
                            {icon && (
                                <span
                                    aria-hidden="true"
                                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"
                                >
                                    {icon}
                                </span>
                            )}
                            <div className="min-w-0">
                                <SheetTitle className="truncate">
                                    {title}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5 line-clamp-2">
                                    {description}
                                </SheetDescription>
                            </div>
                        </div>
                        <SheetClose
                            render={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={closeLabel}
                                    disabled={closeDisabled}
                                    className="size-8 shrink-0 rounded-full"
                                >
                                    <X
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </Button>
                            }
                        />
                    </SheetHeader>

                    <div
                        className={cn(
                            "min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-muted/15 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]",
                            contentClassName,
                        )}
                    >
                        {children}
                    </div>

                    {footer && (
                        <SheetFooter className="shrink-0 gap-2.5 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                            {footer}
                        </SheetFooter>
                    )}
                </SheetContent>
            </SheetPortal>
        </Sheet>
    );
}

interface SidebarSelection<T> {
    item: T | null;
    setItem: Dispatch<SetStateAction<T | null>>;
    open: boolean;
    openWith: (item: T) => void;
    close: () => void;
    handleOpenChange: (open: boolean) => void;
    handleOpenChangeComplete: (open: boolean) => void;
}

function useSidebarSelection<T>(): SidebarSelection<T> {
    const [item, setItem] = useState<T | null>(null);
    const [open, setOpen] = useState(false);
    const openWith = useCallback((nextItem: T) => {
        setItem(nextItem);
        setOpen(true);
    }, []);
    const close = useCallback(() => setOpen(false), []);
    const handleOpenChange = useCallback((nextOpen: boolean) => {
        setOpen(nextOpen);
    }, []);
    const handleOpenChangeComplete = useCallback((nextOpen: boolean) => {
        if (!nextOpen) setItem(null);
    }, []);

    return {
        item,
        setItem,
        open,
        openWith,
        close,
        handleOpenChange,
        handleOpenChangeComplete,
    };
}

export { SidebarPanel, useSidebarSelection, type SidebarPanelProps };
