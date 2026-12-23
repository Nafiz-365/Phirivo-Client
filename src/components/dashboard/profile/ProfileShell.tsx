"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";

export function ProfileShell({
    eyebrow,
    title,
    description,
    actions,
    children,
}: {
    eyebrow: string;
    title: string;
    description?: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow={eyebrow}
                    title={title}
                    description={description}
                >
                    {actions}
                </DashboardPageHeader>
                {children}
            </main>
        </MotionConfig>
    );
}
