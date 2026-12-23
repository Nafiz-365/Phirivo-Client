"use client";

import {
    useId,
    useState,
    type ChangeEvent,
    type DragEvent,
    type KeyboardEvent,
} from "react";
import {
    AlertCircle,
    ImagePlus,
    Images,
    Link2,
    Loader2,
    Plus,
    Star,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    LISTING_IMAGE_MAX_BYTES,
    uploadImageFile,
    validateImageFile,
} from "@/lib/image-upload";
import { cn } from "@/lib/utils";

interface ListingPhotoManagerProps {
    images: string[];
    onChange: (images: string[]) => void;
    onUploadingChange?: (uploading: boolean) => void;
    maxImages?: number;
    error?: string;
    errorId?: string;
    inputId?: string;
}

interface UploadProgress {
    current: number;
    total: number;
}

function isValidImageUrl(value: string) {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

export function ListingPhotoManager({
    images,
    onChange,
    onUploadingChange,
    maxImages = 10,
    error,
    errorId,
    inputId,
}: ListingPhotoManagerProps) {
    const generatedInputId = useId();
    const fileInputId = inputId ?? generatedInputId;
    const urlErrorId = `${generatedInputId}-url-error`;
    const photoErrorId = errorId ?? `${generatedInputId}-error`;

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] =
        useState<UploadProgress | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [urlInput, setUrlInput] = useState("");
    const [urlError, setUrlError] = useState("");

    const remaining = Math.max(0, maxImages - images.length);
    const canAdd = remaining > 0;
    const isBusy = isUploading;

    const fileDescribedBy = error ? photoErrorId : undefined;
    const urlDescribedBy = urlError ? urlErrorId : undefined;

    async function handleFiles(files: File[]) {
        if (files.length === 0) return;

        if (images.length >= maxImages) {
            toast.error(`You can add up to ${maxImages} photos.`);
            return;
        }

        const slots = maxImages - images.length;
        if (files.length > slots) {
            toast.error(
                slots === 1
                    ? "Only 1 more photo can be added."
                    : `Only ${slots} more photos can be added.`,
            );
            return;
        }

        for (const file of files) {
            const validationError = validateImageFile(
                file,
                LISTING_IMAGE_MAX_BYTES,
            );
            if (validationError) {
                toast.error(`${file.name}: ${validationError}`);
                return;
            }
        }

        setIsUploading(true);
        onUploadingChange?.(true);
        const uploadedUrls: string[] = [];
        let failureMessage: string | null = null;

        try {
            for (let index = 0; index < files.length; index += 1) {
                setUploadProgress({
                    current: index + 1,
                    total: files.length,
                });
                const url = await uploadImageFile(files[index], "listing");
                uploadedUrls.push(url);
            }
        } catch (uploadError) {
            failureMessage =
                uploadError instanceof Error
                    ? uploadError.message
                    : "Photo upload failed.";
        } finally {
            if (uploadedUrls.length > 0) {
                onChange([...images, ...uploadedUrls]);
            }

            if (failureMessage) {
                toast.error(
                    uploadedUrls.length > 0
                        ? `${uploadedUrls.length} of ${files.length} photos uploaded. ${failureMessage}`
                        : failureMessage,
                );
            } else if (uploadedUrls.length > 0) {
                toast.success(
                    uploadedUrls.length === 1
                        ? "Photo uploaded."
                        : `${uploadedUrls.length} photos uploaded.`,
                );
            }

            setUploadProgress(null);
            setIsUploading(false);
            onUploadingChange?.(false);
        }
    }

    function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const files = Array.from(input.files ?? []);
        input.value = "";
        if (files.length > 0) {
            void handleFiles(files);
        }
    }

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(false);
        if (isBusy || !canAdd) return;
        const files = Array.from(event.dataTransfer.files ?? []);
        if (files.length > 0) {
            void handleFiles(files);
        }
    }

    function handleDragLeave(event: DragEvent<HTMLDivElement>) {
        if (
            event.currentTarget.contains(event.relatedTarget as Node | null)
        ) {
            return;
        }
        setIsDragging(false);
    }

    function makeCover(index: number) {
        if (isBusy || index <= 0 || index >= images.length) return;
        const next = [...images];
        const [selected] = next.splice(index, 1);
        onChange([selected, ...next]);
    }

    function removeImage(index: number) {
        if (isBusy) return;
        onChange(images.filter((_, imageIndex) => imageIndex !== index));
    }

    function addImageUrl() {
        const value = urlInput.trim();
        if (!value) {
            setUrlError("Enter an image URL.");
            return;
        }
        if (!canAdd) {
            setUrlError(`You can add up to ${maxImages} photos.`);
            return;
        }
        if (!isValidImageUrl(value)) {
            setUrlError(
                "Enter a valid image URL starting with http:// or https://.",
            );
            return;
        }
        if (images.includes(value)) {
            setUrlError("This image is already added.");
            return;
        }

        onChange([...images, value]);
        setUrlInput("");
        setUrlError("");
    }

    function handleUrlKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        addImageUrl();
    }

    const uploadHeadline = isUploading && uploadProgress
        ? `Uploading ${uploadProgress.current} of ${uploadProgress.total}...`
        : images.length > 0
          ? "Add more photos"
          : "Upload listing photos";

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                    {images.length > 0
                        ? "The first photo is used as your cover image."
                        : `Add up to ${maxImages} photos.`}
                </p>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                    {images.length}/{maxImages}
                </span>
            </div>

            {images.length > 0 && (
                <ul
                    aria-label="Listing photos"
                    className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4"
                >
                    {images.map((url, index) => (
                        <li
                            key={`${url}-${index}`}
                            className="overflow-hidden rounded-xl border border-border/70 bg-muted/20"
                        >
                            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={url}
                                    alt={`Listing photo ${index + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="size-full object-cover"
                                />
                                {index === 0 && (
                                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-xs backdrop-blur-sm">
                                        <Star
                                            aria-hidden="true"
                                            className="size-3 fill-current"
                                        />
                                        Cover
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-between gap-1 border-t border-border/70 bg-card p-1.5">
                                <span className="pl-1 text-[11px] font-medium text-muted-foreground">
                                    Photo {index + 1}
                                </span>
                                <div className="flex items-center gap-1">
                                    {index > 0 && (
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => makeCover(index)}
                                            aria-label={`Make photo ${index + 1} the cover`}
                                            title="Make cover"
                                            className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50"
                                        >
                                            <Star
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => removeImage(index)}
                                        aria-label={`Remove photo ${index + 1}`}
                                        title="Remove photo"
                                        className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50"
                                    >
                                        <Trash2
                                            aria-hidden="true"
                                            className="size-3.5"
                                        />
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {canAdd ? (
                <div
                    onDragEnter={(event) => {
                        event.preventDefault();
                        if (!isBusy) setIsDragging(true);
                    }}
                    onDragOver={(event) => {
                        event.preventDefault();
                        if (!isBusy) {
                            event.dataTransfer.dropEffect = "copy";
                            setIsDragging(true);
                        }
                    }}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={cn(
                        "rounded-xl border border-dashed p-4 transition-colors focus-within:ring-2 focus-within:ring-primary/30",
                        isDragging
                            ? "border-primary bg-primary/5"
                            : "border-border bg-muted/20 hover:border-primary/35 hover:bg-muted/35",
                        isBusy && "pointer-events-none opacity-75",
                    )}
                >
                    <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                        <span
                            className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-xl",
                                isUploading
                                    ? "bg-primary/10 text-primary"
                                    : "bg-background text-muted-foreground ring-1 ring-border",
                            )}
                        >
                            {isUploading ? (
                                <Loader2
                                    aria-hidden="true"
                                    className="size-5 animate-spin"
                                />
                            ) : (
                                <ImagePlus
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            )}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                                {uploadHeadline}
                            </p>
                            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                {isUploading
                                    ? "Keep this page open until uploads finish."
                                    : `Drag and drop images here, or choose files. ${remaining} ${
                                          remaining === 1 ? "slot" : "slots"
                                      } left.`}
                            </p>
                        </div>
                        <label
                            htmlFor={fileInputId}
                            className={cn(
                                buttonVariants({
                                    variant: "outline",
                                    size: "sm",
                                }),
                                "h-9 shrink-0 cursor-pointer rounded-xl bg-background",
                                isUploading && "pointer-events-none opacity-50",
                            )}
                        >
                            {isUploading ? (
                                <Loader2
                                    aria-hidden="true"
                                    className="size-3.5 animate-spin"
                                />
                            ) : (
                                <Images
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            )}
                            {images.length > 0 ? "Add photos" : "Choose photos"}
                        </label>
                        <input
                            id={fileInputId}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            disabled={isUploading}
                            onChange={handleInputChange}
                            aria-describedby={fileDescribedBy}
                            aria-invalid={Boolean(error)}
                            className="sr-only"
                        />
                    </div>
                </div>
            ) : (
                <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
                    <Images aria-hidden="true" className="size-4 shrink-0" />
                    {maxImages} of {maxImages} photos added. Remove one to add
                    another.
                </div>
            )}

            <div className="space-y-1.5">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                        <Link2
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            type="url"
                            inputMode="url"
                            autoComplete="off"
                            value={urlInput}
                            onChange={(event) => {
                                setUrlInput(event.target.value);
                                if (urlError) setUrlError("");
                            }}
                            onKeyDown={handleUrlKeyDown}
                            disabled={isBusy || !canAdd}
                            placeholder="Or paste an image URL"
                            aria-label="Add image by URL"
                            aria-invalid={Boolean(urlError)}
                            aria-describedby={urlDescribedBy}
                            className="h-10 rounded-xl bg-background pl-9"
                        />
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy || !canAdd || !urlInput.trim()}
                        onClick={addImageUrl}
                        className="h-10 rounded-xl"
                    >
                        <Plus aria-hidden="true" className="size-3.5" />
                        Add URL
                    </Button>
                </div>
                <p className="text-[11px] leading-5 text-muted-foreground">
                    JPEG, PNG, or WebP. Up to 5 MB per image.
                </p>
                {urlError && (
                    <p
                        id={urlErrorId}
                        role="alert"
                        className="flex items-start gap-1.5 text-xs font-medium text-destructive"
                    >
                        <AlertCircle
                            aria-hidden="true"
                            className="mt-0.5 size-3.5 shrink-0"
                        />
                        <span>{urlError}</span>
                    </p>
                )}
            </div>

            {error && (
                <p
                    id={photoErrorId}
                    role="alert"
                    className="flex items-start gap-1.5 text-xs font-medium text-destructive"
                >
                    <AlertCircle
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0"
                    />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}
