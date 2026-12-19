"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetPortal = DialogPrimitive.Portal;
const SheetClose = DialogPrimitive.Close;

function SheetBackdrop({ className }: { className?: string }) {
    return (
        <DialogPrimitive.Backdrop
            className={cn("fixed inset-0 z-[80] bg-black/30", className)}
        />
    );
}

function SheetContent({
    className,
    side = "right",
    ...props
}: React.ComponentProps<typeof DialogPrimitive.Popup> & {
    side?: "left" | "right";
}) {
    return (
        <DialogPrimitive.Popup
            className={cn(
                "fixed top-0 z-[90] h-full w-[min(88vw,22rem)] bg-background p-5 shadow-2xl",
                side === "right" ? "right-0" : "left-0",
                className,
            )}
            {...props}
        />
    );
}

export {
    Sheet,
    SheetTrigger,
    SheetPortal,
    SheetClose,
    SheetBackdrop,
    SheetContent,
};
