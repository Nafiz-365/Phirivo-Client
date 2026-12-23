"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function DashboardPageHeader({
    eyebrow,
    title,
    description,
    children,
}: {
    eyebrow: string;
    title: string;
    description?: string;
    children?: ReactNode;
}) {
    return (
        <motion.header
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
            <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {eyebrow}
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {children && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    {children}
                </div>
            )}
        </motion.header>
    );
}
