"use client";

import { useId, useState, type ChangeEvent } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/profile";
import { cn } from "@/lib/utils";

const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function validateProfileImage(file: File) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return "Use a JPEG, PNG, or WebP image.";
    }
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
        return "Image must be larger than 0 bytes and no larger than 5 MB.";
    }
    return null;
}

export function ProfileAvatarEditor({
    name,
    image,
    onImageChange,
    onUploadingChange,
    size = "lg",
    shape = "circle",
    uploadLabel = "Upload profile photo",
    removeLabel = "Remove photo",
    className,
}: {
    name?: string | null;
    image?: string | null;
    onImageChange: (url: string) => void;
    onUploadingChange?: (uploading: boolean) => void;
    size?: "md" | "lg" | "xl";
    shape?: "circle" | "rounded";
    uploadLabel?: string;
    removeLabel?: string;
    className?: string;
}) {
    const inputId = useId();
    const [isUploading, setIsUploading] = useState(false);

    const sizeClass =
        size === "xl"
            ? "size-24"
            : size === "lg"
              ? "size-20"
              : "size-16";
    const fallbackTextClass =
        size === "xl"
            ? "text-xl"
            : size === "lg"
              ? "text-lg"
              : "text-base";
    const shapeClass = shape === "rounded" ? "rounded-2xl" : "rounded-full";

    async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) return;

        const validationError = validateProfileImage(file);
        if (validationError) {
            toast.error(validationError);
            input.value = "";
            return;
        }

        setIsUploading(true);
        onUploadingChange?.(true);
        try {
            const body = new FormData();
            body.set("image", file);
            body.set("purpose", "profile");
            const response = await fetch("/api/upload/image", {
                method: "POST",
                body,
            });
            const result: unknown = await response.json().catch(() => null);
            const url =
                typeof result === "object" &&
                result !== null &&
                "url" in result &&
                typeof result.url === "string"
                    ? result.url
                    : null;
            if (!response.ok || !url) {
                const message =
                    typeof result === "object" &&
                    result !== null &&
                    "error" in result &&
                    typeof result.error === "string"
                        ? result.error
                        : "Image upload failed.";
                throw new Error(message);
            }

            onImageChange(url);
            toast.success("Image uploaded. Save changes to apply.");
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "Image upload failed.",
            );
        } finally {
            input.value = "";
            setIsUploading(false);
            onUploadingChange?.(false);
        }
    }

    function handleRemove() {
        onImageChange("");
        toast.info("Image removed. Save changes to apply.");
    }

    return (
        <div
            className={cn(
                "flex shrink-0 flex-col items-center gap-1.5",
                className,
            )}
        >
            <div className="relative w-fit">
                <Avatar
                    className={cn(
                        sizeClass,
                        shapeClass,
                        "shadow-xs ring-2 ring-background",
                    )}
                >
                    {image && <AvatarImage src={image} alt="" />}
                    <AvatarFallback
                        className={cn(
                            fallbackTextClass,
                            shapeClass,
                            "font-semibold",
                        )}
                    >
                        {getInitials(name)}
                    </AvatarFallback>
                </Avatar>

                <label
                    htmlFor={inputId}
                    className={cn(
                        "absolute -bottom-1 -right-1 grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-muted focus-within:ring-2 focus-within:ring-primary/30",
                        isUploading && "pointer-events-none opacity-70",
                    )}
                >
                    <input
                        id={inputId}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploading}
                        onChange={handleFileChange}
                        className="sr-only"
                    />
                    {isUploading ? (
                        <Loader2
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                        />
                    ) : (
                        <Camera aria-hidden="true" className="size-3.5" />
                    )}
                    <span className="sr-only">{uploadLabel}</span>
                </label>
            </div>

            {image && (
                <button
                    type="button"
                    disabled={isUploading}
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50"
                >
                    <Trash2 aria-hidden="true" className="size-3" />
                    {removeLabel}
                </button>
            )}
        </div>
    );
}
