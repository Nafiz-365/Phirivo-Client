"use client";

import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

interface ImageUploaderProps {
    purpose: "profile" | "listing";
    multiple?: boolean;
    onUploaded: (urls: string[]) => void;
}

export function ImageUploader({
    purpose,
    multiple = true,
    onUploaded,
}: ImageUploaderProps) {
    const [isUploading, setIsUploading] = useState(false);

    async function uploadImages(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const files = Array.from(input.files ?? []);
        if (files.length === 0) return;

        setIsUploading(true);
        const uploadedUrls: string[] = [];
        try {
            for (const file of files) {
                const body = new FormData();
                body.set("image", file);
                body.set("purpose", purpose);
                const response = await fetch("/api/upload/image", {
                    method: "POST",
                    body,
                });
                const result: unknown = await response.json();
                if (
                    !response.ok ||
                    typeof result !== "object" ||
                    result === null ||
                    !("url" in result) ||
                    typeof result.url !== "string"
                ) {
                    const message =
                        typeof result === "object" &&
                        result !== null &&
                        "error" in result &&
                        typeof result.error === "string"
                            ? result.error
                            : "Image upload failed.";
                    throw new Error(message);
                }
                uploadedUrls.push(result.url);
                onUploaded([result.url]);
            }
            toast.success(
                uploadedUrls.length === 1
                    ? "Image uploaded."
                    : `${uploadedUrls.length} images uploaded.`,
            );
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Image upload failed.");
        } finally {
            input.value = "";
            setIsUploading(false);
        }
    }

    return (
        <div className="space-y-1.5">
            <label className="text-sm font-medium">
                {purpose === "listing" ? "Upload listing images" : "Upload profile image"}
            </label>
            <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple={multiple}
                disabled={isUploading}
                aria-label={
                    purpose === "listing" ? "Upload listing images" : "Upload profile image"
                }
                onChange={uploadImages}
            />
            <p className="text-xs text-muted-foreground">
                {isUploading
                    ? "Uploading..."
                    : "JPEG, PNG, or WebP; up to 5 MB per image."}
            </p>
        </div>
    );
}
