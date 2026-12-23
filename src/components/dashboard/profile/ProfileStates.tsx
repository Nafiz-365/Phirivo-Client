"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ProfileLoadingState() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-4"
        >
            <span className="sr-only">Loading your profile...</span>
            <div aria-hidden="true" className="space-y-4">
                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
                        <Skeleton className="size-20 shrink-0 rounded-full" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <Skeleton className="h-5 w-24 rounded-full" />
                            <Skeleton className="h-6 w-44 max-w-full" />
                            <Skeleton className="h-4 w-56 max-w-full" />
                        </div>
                        <div className="grid w-full grid-cols-3 gap-2 sm:w-72">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-16 rounded-xl"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.85fr)]">
                    <Card className="rounded-2xl shadow-xs">
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <Skeleton className="size-9 shrink-0 rounded-xl" />
                                <div className="space-y-1.5">
                                    <Skeleton className="h-5 w-36" />
                                    <Skeleton className="h-3 w-52" />
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-10 w-full rounded-xl" />
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-16" />
                                    <Skeleton className="h-10 w-full rounded-xl" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-10 w-full rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-24 w-full rounded-xl" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="h-fit rounded-2xl shadow-xs">
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <Skeleton className="size-9 shrink-0 rounded-xl" />
                                <div className="space-y-1.5">
                                    <Skeleton className="h-5 w-28" />
                                    <Skeleton className="h-3 w-44" />
                                </div>
                            </div>
                            {Array.from({ length: 3 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3"
                                >
                                    <Skeleton className="size-8 shrink-0 rounded-lg" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-2/3" />
                                        <Skeleton className="h-3 w-1/2" />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export function ProfileErrorState({
    title = "Could not load your profile",
    description = "Check your connection and try again.",
    onRetry,
    isRetrying = false,
}: {
    title?: string;
    description?: string;
    onRetry: () => void;
    isRetrying?: boolean;
}) {
    return (
        <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
            <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">
                    {title}
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                    {description}
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-10 rounded-xl"
                    disabled={isRetrying}
                    onClick={onRetry}
                >
                    <RefreshCw
                        aria-hidden="true"
                        className={cn("size-4", isRetrying && "animate-spin")}
                    />
                    Try again
                </Button>
            </CardContent>
        </Card>
    );
}
