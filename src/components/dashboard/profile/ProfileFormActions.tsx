import { CheckCircle2, Loader2, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProfileFormActions({
    isDirty,
    isPending,
    isUploading = false,
    isValid = true,
    validationMessage = "Complete the required fields to save.",
    onReset,
    submitLabel = "Save changes",
}: {
    isDirty: boolean;
    isPending: boolean;
    isUploading?: boolean;
    isValid?: boolean;
    validationMessage?: string;
    onReset: () => void;
    submitLabel?: string;
}) {
    const isBusy = isPending || isUploading;
    const canSave = isDirty && isValid && !isBusy;

    return (
        <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p
                aria-live="polite"
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
                {isPending ? (
                    <>
                        <Loader2
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                        />
                        Saving changes...
                    </>
                ) : isUploading ? (
                    <>
                        <Loader2
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                        />
                        Uploading image...
                    </>
                ) : !isValid ? (
                    <>
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-destructive"
                        />
                        {validationMessage}
                    </>
                ) : isDirty ? (
                    <>
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-accent"
                        />
                        Unsaved changes
                    </>
                ) : (
                    <>
                        <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5 text-primary"
                        />
                        All changes saved
                    </>
                )}
            </p>

            <div className="flex flex-wrap gap-2 sm:justify-end">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-10 rounded-xl"
                    disabled={!isDirty || isBusy}
                    onClick={onReset}
                >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Reset
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    className="h-10 rounded-xl sm:min-w-36"
                    disabled={!canSave}
                >
                    {isPending ? (
                        <Loader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                        />
                    ) : (
                        <Save aria-hidden="true" className="size-4" />
                    )}
                    {isPending ? "Saving..." : submitLabel}
                </Button>
            </div>
        </div>
    );
}
