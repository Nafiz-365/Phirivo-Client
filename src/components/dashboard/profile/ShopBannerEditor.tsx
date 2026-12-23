"use client";

import { useId, useState, type ChangeEvent } from "react";
import { ImagePlus, Loader2, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { ShopBannerVisual } from "@/components/shop/ShopBannerVisual";
import {
    SHOP_BANNER_MAX_BYTES,
    uploadImageFile,
    validateImageFile,
} from "@/lib/image-upload";
import { cn } from "@/lib/utils";

export function ShopBannerEditor({
    banner,
    storeName,
    onBannerChange,
    onUploadingChange,
}: {
    banner?: string | null;
    storeName?: string | null;
    onBannerChange: (url: string) => void;
    onUploadingChange?: (uploading: boolean) => void;
}) {
    const inputId = useId();
    const [isUploading, setIsUploading] = useState(false);

    async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) return;

        const validationError = validateImageFile(
            file,
            SHOP_BANNER_MAX_BYTES,
        );
        if (validationError) {
            toast.error(validationError);
            input.value = "";
            return;
        }

        setIsUploading(true);
        onUploadingChange?.(true);
        try {
            const url = await uploadImageFile(file, "shop-banner");
            onBannerChange(url);
            toast.success("Banner uploaded. Save changes to apply.");
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "Banner upload failed.",
            );
        } finally {
            input.value = "";
            setIsUploading(false);
            onUploadingChange?.(false);
        }
    }

    function handleRemove() {
        onBannerChange("");
        toast.info("Banner removed. Save changes to apply.");
    }

    return (
        <div className="relative">
            <ShopBannerVisual
                banner={banner}
                storeName={storeName}
                className="h-32 sm:h-40"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/25 via-transparent to-foreground/10"
            />
            <span className="absolute left-4 top-4 hidden items-center gap-1.5 rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/15 backdrop-blur-sm sm:inline-flex">
                <Store aria-hidden="true" className="size-3.5" />
                Storefront
            </span>
            <div className="absolute right-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-1.5">
                <label
                    htmlFor={inputId}
                    className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-8 cursor-pointer border-border/70 bg-background/90 px-2.5 text-xs shadow-xs backdrop-blur-sm hover:bg-background",
                        isUploading && "pointer-events-none opacity-60",
                    )}
                >
                    {isUploading ? (
                        <Loader2
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                        />
                    ) : (
                        <ImagePlus aria-hidden="true" className="size-3.5" />
                    )}
                    {banner ? "Change banner" : "Add banner"}
                    <input
                        id={inputId}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploading}
                        onChange={handleFileChange}
                        className="sr-only"
                    />
                </label>
                {banner && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploading}
                        onClick={handleRemove}
                        className="h-8 border-border/70 bg-background/90 px-2.5 text-xs shadow-xs backdrop-blur-sm hover:bg-background"
                    >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        Remove
                    </Button>
                )}
            </div>
        </div>
    );
}
