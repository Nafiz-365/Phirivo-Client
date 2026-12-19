"use client";

import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

interface IdentityDocumentUploaderProps {
    onUploaded: (reference: string) => void;
}

export function IdentityDocumentUploader({
    onUploaded,
}: IdentityDocumentUploaderProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [fileName, setFileName] = useState("");

    async function uploadDocument(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const document = input.files?.[0];
        if (!document) return;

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
            toast.error(error instanceof Error ? error.message : "Document upload failed.");
        } finally {
            input.value = "";
            setIsUploading(false);
        }
    }

    return (
        <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="seller-identity-document">
                Identity document
            </label>
            <Input
                id="seller-identity-document"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                disabled={isUploading}
                onChange={uploadDocument}
                required={!fileName}
            />
            <p className="text-xs text-muted-foreground">
                {isUploading
                    ? "Uploading securely..."
                    : fileName
                      ? `${fileName} uploaded privately.`
                      : "PDF, JPEG, PNG, or WebP; up to 10 MB. Visible to admins only."}
            </p>
        </div>
    );
}
