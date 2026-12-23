"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface IdentityDocumentUploaderProps {
    onUploaded: (reference: string) => void;
}

const ALLOWED_TYPES = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function validateDocument(document: File) {
    if (!ALLOWED_TYPES.has(document.type)) {
        return "Upload a PDF, JPEG, PNG, or WebP file.";
    }
    if (document.size > MAX_FILE_SIZE) {
        return "Identity document must be 10 MB or smaller.";
    }
    return null;
}

export function IdentityDocumentUploader({
    onUploaded,
}: IdentityDocumentUploaderProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [fileName, setFileName] = useState("");

    async function uploadFile(document: File) {
        const validationError = validateDocument(document);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        setIsUploading(true);
        try {
            const body = new FormData();
            body.set("document", document);
            const response = await fetch("/api/upload/identity-document", {
                method: "POST",
                body,
            });
            const result: unknown = await response.json();
            if (
                !response.ok ||
                typeof result !== "object" ||
                result === null ||
                !("reference" in result) ||
                typeof result.reference !== "string"
            ) {
                const message =
                    typeof result === "object" &&
                    result !== null &&
                    "error" in result &&
                    typeof result.error === "string"
                        ? result.error
                        : "Document upload failed.";
                throw new Error(message);
            }

            onUploaded(result.reference);
            setFileName(document.name);
            toast.success("Identity document stored privately.");
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Document upload failed.",
            );
        } finally {
            setIsUploading(false);
        }
    }

    function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const document = input.files?.[0];
        if (!document) return;
        void uploadFile(document).finally(() => {
            input.value = "";
        });
    }

    function handleDrop(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setIsDragging(false);
        if (isUploading) return;
        const document = event.dataTransfer.files?.[0];
        if (document) {
            void uploadFile(document);
        }
    }

    return (
        <div className="space-y-1.5">
            <label
                onDragEnter={(event) => {
                    event.preventDefault();
                    if (!isUploading) setIsDragging(true);
                }}
                onDragOver={(event) => {
                    event.preventDefault();
                    if (!isUploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                    "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30",
                    isDragging
                        ? "border-primary bg-primary/5"
                        : fileName
                          ? "border-primary/30 bg-primary/5 hover:border-primary/50"
                          : "border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40",
                    isUploading && "pointer-events-none opacity-70",
                )}
            >
                <input
                    id="seller-identity-document"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    disabled={isUploading}
                    onChange={handleInputChange}
                    className="sr-only"
                />
                <span
                    className={cn(
                        "grid size-10 place-items-center rounded-xl",
                        fileName
                            ? "bg-primary/10 text-primary"
                            : "bg-background text-muted-foreground ring-1 ring-border",
                    )}
                >
                    {isUploading ? (
                        <Loader2
                            aria-hidden="true"
                            className="size-5 animate-spin"
                        />
                    ) : fileName ? (
                        <CheckCircle2
                            aria-hidden="true"
                            className="size-5"
                        />
                    ) : (
                        <UploadCloud
                            aria-hidden="true"
                            className="size-5"
                        />
                    )}
                </span>
                <span className="mt-2 text-sm font-medium">
                    {isUploading
                        ? "Uploading securely..."
                        : fileName
                          ? fileName
                          : "Click to upload or drag and drop"}
                </span>
                <span className="mt-1 text-xs text-muted-foreground">
                    {isUploading
                        ? "Please wait while your document is stored privately."
                        : fileName
                          ? "Uploaded privately. Click to replace the file."
                          : "PDF, JPEG, PNG, or WebP · up to 10 MB"}
                </span>
            </label>
            <p className="text-xs text-muted-foreground">
                Visible only to administrators for verification.
            </p>
        </div>
    );
}
