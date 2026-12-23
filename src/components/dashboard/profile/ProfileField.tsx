import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ProfileFieldProps {
    id: string;
    label: string;
    value: string;
    onChange?: (value: string) => void;
    type?: string;
    placeholder?: string;
    hint?: string;
    maxLength?: number;
    minLength?: number;
    required?: boolean;
    disabled?: boolean;
    autoComplete?: string;
    inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
    multiline?: boolean;
    rows?: number;
    showCount?: boolean;
    className?: string;
}

export function ProfileField({
    id,
    label,
    value,
    onChange,
    type = "text",
    placeholder,
    hint,
    maxLength,
    minLength,
    required,
    disabled,
    autoComplete,
    inputMode,
    multiline = false,
    rows = 3,
    showCount = false,
    className,
}: ProfileFieldProps) {
    const descriptionId = hint ? `${id}-hint` : undefined;

    return (
        <div className={cn("space-y-1.5", className)}>
            <div className="flex items-center justify-between gap-2">
                <label
                    htmlFor={id}
                    className="text-sm font-medium text-foreground"
                >
                    {label}
                    {required && (
                        <span
                            aria-hidden="true"
                            className="ml-0.5 text-destructive"
                        >
                            *
                        </span>
                    )}
                </label>
                {showCount && maxLength && (
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                        {value.length}/{maxLength}
                    </span>
                )}
            </div>

            {multiline ? (
                <Textarea
                    id={id}
                    value={value}
                    onChange={(event) => onChange?.(event.target.value)}
                    placeholder={placeholder}
                    maxLength={maxLength}
                    minLength={minLength}
                    required={required}
                    disabled={disabled}
                    rows={rows}
                    aria-describedby={descriptionId}
                    className="min-h-24 rounded-xl"
                />
            ) : (
                <Input
                    id={id}
                    type={type}
                    value={value}
                    onChange={(event) => onChange?.(event.target.value)}
                    placeholder={placeholder}
                    maxLength={maxLength}
                    minLength={minLength}
                    required={required}
                    disabled={disabled}
                    autoComplete={autoComplete}
                    inputMode={inputMode}
                    aria-describedby={descriptionId}
                    className="h-10 rounded-xl"
                />
            )}

            {hint && (
                <p
                    id={descriptionId}
                    className="text-xs leading-5 text-muted-foreground"
                >
                    {hint}
                </p>
            )}
        </div>
    );
}
