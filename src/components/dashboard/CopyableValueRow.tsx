"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyableValueRowProps {
    label: string;
    value?: string | null;
    mono?: boolean;
    className?: string;
}

function CopyableValueRow({
    label,
    value,
    mono = true,
    className,
}: CopyableValueRowProps) {
    const [copied, setCopied] = useState(false);
    const timeoutRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    async function handleCopy() {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current);
            }
            timeoutRef.current = window.setTimeout(() => {
                setCopied(false);
                timeoutRef.current = null;
            }, 1600);
        } catch {
            // Clipboard unavailable
        }
    }

    return (
        <div
            className={cn(
                "flex items-center justify-between gap-3 border-t border-border/70 pt-3 first:border-t-0 first:pt-0",
                className,
            )}
        >
            <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-muted-foreground">
                    {label}
                </p>
                <p
                    title={value || undefined}
                    className={cn(
                        "mt-0.5 truncate text-xs font-medium text-foreground",
                        mono && "font-mono",
                    )}
                >
                    {value || "—"}
                </p>
            </div>
            {value && (
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    title={copied ? "Copied" : `Copy ${label}`}
                    aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
                    className="size-8 shrink-0 rounded-lg"
                    onClick={() => void handleCopy()}
                >
                    {copied ? (
                        <Check
                            aria-hidden="true"
                            className="size-3.5 text-primary"
                        />
                    ) : (
                        <Copy aria-hidden="true" className="size-3.5" />
                    )}
                </Button>
            )}
        </div>
    );
}

export { CopyableValueRow, type CopyableValueRowProps };
