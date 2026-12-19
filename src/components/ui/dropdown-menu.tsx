"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

const DropdownMenu = MenuPrimitive.Root;
const DropdownMenuTrigger = MenuPrimitive.Trigger;
const DropdownMenuPortal = MenuPrimitive.Portal;
const DropdownMenuPositioner = MenuPrimitive.Positioner;

function DropdownMenuContent({
    className,
    ...props
}: React.ComponentProps<typeof MenuPrimitive.Popup>) {
    return (
        <MenuPrimitive.Popup
            className={cn(
                "z-[70] min-w-56 rounded-xl border border-border bg-white p-1.5 shadow-xl",
                className,
            )}
            {...props}
        />
    );
}

function DropdownMenuItem({
    className,
    ...props
}: React.ComponentProps<typeof MenuPrimitive.Item>) {
    return (
        <MenuPrimitive.Item
            className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted",
                className,
            )}
            {...props}
        />
    );
}

function DropdownMenuLink({
    className,
    ...props
}: React.ComponentProps<typeof MenuPrimitive.LinkItem>) {
    return (
        <MenuPrimitive.LinkItem
            className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted",
                className,
            )}
            {...props}
        />
    );
}

function DropdownMenuSeparator({ className }: { className?: string }) {
    return <div className={cn("my-1 h-px bg-border", className)} />;
}

function DropdownMenuLabel({
    className,
    ...props
}: React.ComponentProps<"div">) {
    return (
        <div
            className={cn("border-b border-border px-3 py-2.5", className)}
            {...props}
        />
    );
}

export {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuPortal,
    DropdownMenuPositioner,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLink,
    DropdownMenuSeparator,
    DropdownMenuLabel,
};
