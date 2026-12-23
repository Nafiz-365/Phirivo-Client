"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShopShareButton({ storeName }: { storeName: string }) {
    async function handleShare() {
        const url = window.location.href;
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({
                    title: `${storeName} on Phirivo`,
                    url,
                });
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }
                toast.error("Could not open share options.");
            }
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Shop link copied.");
        } catch {
            toast.error("Could not copy the link.");
        }
    }

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="h-9 rounded-xl border-border/70 bg-background/90 shadow-xs backdrop-blur-sm hover:bg-background"
        >
            <Share2 aria-hidden="true" className="size-3.5" />
            Share shop
        </Button>
    );
}
