"use client";

import { Button } from "@/components/ui/button";
import type { Listing } from "@/lib/listings";
import { formatBdt } from "@/lib/profile";
import { cn } from "@/lib/utils";

interface ListingMobileBuyBarProps {
    listing: Listing;
    visible: boolean;
    onBuy: () => void;
}

export function ListingMobileBuyBar({
    listing,
    visible,
    onBuy,
}: ListingMobileBuyBarProps) {
    const isAvailable = listing.status === "approved";
    const isShown = visible && isAvailable;

    return (
        <div
            aria-hidden={!isShown}
            inert={!isShown}
            className={cn(
                "fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg shadow-foreground/10 backdrop-blur-md transition-transform duration-300 ease-out lg:hidden motion-reduce:transition-none",
                isShown
                    ? "translate-y-0"
                    : "pointer-events-none translate-y-full",
            )}
        >
            <div className="mx-auto flex max-w-7xl items-center gap-3">
                <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold leading-tight text-primary tabular-nums">
                        {formatBdt(listing.price)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {listing.title}
                    </p>
                </div>
                <Button
                    type="button"
                    size="lg"
                    variant="accent"
                    onClick={onBuy}
                    disabled={!isAvailable}
                    className="h-12 shrink-0 rounded-xl px-5 text-sm font-bold shadow-sm shadow-accent/25"
                >
                    {isAvailable ? "Buy Now" : "Unavailable"}
                </Button>
            </div>
        </div>
    );
}
