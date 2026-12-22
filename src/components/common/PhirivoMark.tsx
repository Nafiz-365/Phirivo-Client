"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

type PhirivoMarkProps = {
    className?: string;
    tone?: "dark" | "light" | "on-brand";
    animated?: boolean;
};

const DRAW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
export function PhirivoMark({
    className,
    tone = "dark",
    animated = false,
}: PhirivoMarkProps) {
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

    if (!animated) {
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

    return (
        <motion.svg
            viewBox="0 0 64 64"
            fill="none"
            className={cn("size-9 shrink-0 overflow-visible", className)}
            aria-hidden="true"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: DRAW_EASE }}
        >
            {tone !== "on-brand" && (
                <rect width="64" height="64" rx="14" fill={bgColor} />
            )}

            {/* 1. Stem draws in — the trusted marketplace foundation */}
            <motion.path
                d="M 17 14 L 17 50"
                stroke={stemColor}
                strokeWidth={6}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                    pathLength: { duration: 0.35, ease: DRAW_EASE },
                    opacity: { duration: 0.15 },
                }}
            />

            {/* 2. Bowl curves out and returns — goods circulating back */}
            <motion.path
                d="M 17 14 C 35 14, 47 24, 47 36 C 47 44, 35 48, 22 48"
                stroke={bowlColor}
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                    pathLength: {
                        duration: 0.65,
                        delay: 0.25,
                        ease: DRAW_EASE,
                    },
                    opacity: { duration: 0.15, delay: 0.25 },
                }}
            />

            {/* 3. Coral arrowhead glides in smoothly — giving it a second life */}
            <motion.path
                d="M 30 41 L 22 48 L 30 55"
                stroke={arrowColor}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                style={{ transformOrigin: "22px 48px" }}
                initial={{ pathLength: 0, opacity: 0, scale: 0.95 }}
                animate={{ pathLength: 1, opacity: 1, scale: 1 }}
                transition={{
                    pathLength: {
                        duration: 0.5,
                        delay: 0.72,
                        ease: DRAW_EASE,
                    },
                    opacity: {
                        duration: 0.3,
                        delay: 0.72,
                        ease: "easeOut",
                    },
                    scale: {
                        duration: 0.45,
                        delay: 0.72,
                        ease: DRAW_EASE,
                    },
                }}
            />
        </motion.svg>
    );
}
