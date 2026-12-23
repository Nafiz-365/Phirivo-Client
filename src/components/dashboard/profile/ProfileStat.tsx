import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProfileStat({
    label,
    value,
    hint,
    icon: Icon,
    className,
}: {
    label: string;
    value: ReactNode;
    hint?: string;
    icon?: LucideIcon;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "min-w-0 rounded-xl border border-border/70 bg-background/70 p-2.5 text-left",
                className,
            )}
        >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                {Icon && (
                    <Icon
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-primary"
                    />
                )}
                <span className="truncate">{label}</span>
            </div>
            <p
                title={
                    typeof value === "string" || typeof value === "number"
                        ? String(value)
                        : undefined
                }
                className="mt-1 truncate font-display text-base font-bold tabular-nums sm:text-lg"
            >
                {value}
            </p>
            {hint && (
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {hint}
                </p>
            )}
        </div>
    );
}
