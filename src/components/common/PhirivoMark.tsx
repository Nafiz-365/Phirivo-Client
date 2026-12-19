import { cn } from "@/lib/utils";

type PhirivoMarkProps = {
    className?: string;
    tone?: "dark" | "light" | "on-brand";
};

/**
 * Phirivo brand mark.
 * A "P" whose bowl curves out, returns, and ends in an arrow pointing
 * back at the stem — "goods coming back to the marketplace".
 *
 * tone:
 *   "dark"     → dark green mark on light bg (default)
 *   "light"    → off-white mark on dark bg (footer)
 *   "on-brand" → transparent bg, off-white mark (loader, sitting on green)
 */
export function PhirivoMark({ className, tone = "dark" }: PhirivoMarkProps) {
    const stemColor =
        tone === "on-brand" || tone === "light"
            ? "var(--primary-foreground)"
            : "var(--primary)";
    const bowlColor = stemColor;
    const arrowColor = "var(--accent)";
    const bgColor =
        tone === "on-brand"
            ? "transparent"
            : tone === "light"
              ? "var(--primary)"
              : "var(--card)";

    return (
        <svg
            viewBox="0 0 64 64"
            fill="none"
            className={cn("size-9 shrink-0", className)}
            aria-hidden="true"
        >
            {tone !== "on-brand" && (
                <rect width="64" height="64" rx="14" fill={bgColor} />
            )}

            {/* Stem */}
            <path
                d="M 17 14 L 17 50"
                stroke={stemColor}
                strokeWidth={6}
                strokeLinecap="round"
            />

            {/* Bowl — curves right, down, and returns toward the stem */}
            <path
                d="M 17 14 C 35 14, 47 24, 47 36 C 47 44, 35 48, 22 48"
                stroke={bowlColor}
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
            />

            {/* Arrowhead — points back at the stem */}
            <path
                d="M 30 41 L 22 48 L 30 55"
                stroke={arrowColor}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            />
        </svg>
    );
}
