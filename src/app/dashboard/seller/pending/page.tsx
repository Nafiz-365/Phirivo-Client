"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
    Clock,
    XCircle,
    LogOut,
    ShoppingBag,
    RefreshCw,
    Loader2,
    ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { bffGet } from "@/lib/server-api";
import { queryKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PhirivoMark } from "@/components/common/PhirivoMark";

interface SellerApplication {
    _id: string;
    userId: string;
    businessName: string;
    businessDescription: string;
    nidOrDocument?: string;
    status: "pending" | "approved" | "rejected";
    reviewedAt: string | null;
    createdAt: string;
}

function formatDate(iso: string | null | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export default function SellerPendingPage() {
    const router = useRouter();
    const { user, isLoading, logout } = useAuth();

    const {
        data: application,
        isLoading: isLoadingApp,
        isError: isApplicationError,
        refetch,
        isRefetching,
    } = useQuery({
        queryKey: queryKeys.sellerApplications.me,
        queryFn: () =>
            bffGet<{ application: SellerApplication | null }>(
                "/seller-applications/me",
            ).then((r) => r.application),
        enabled: !!user && user.role === "seller",
    });

    // If the session already says approved (e.g., admin approved while user
    // was on this page and the session got rehydrated), bounce to the real
    // seller dashboard. Safety net alongside proxy.ts.
    useEffect(() => {
        if (
            !isLoading &&
            user?.role === "seller" &&
            user.sellerStatus === "approved"
        ) {
            router.replace("/dashboard/seller");
        }
    }, [isLoading, user?.role, user?.sellerStatus, router]);

    if (isLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const isRejected = application?.status === "rejected";
    const isPending = !application || application.status === "pending";

    const handleRefresh = async () => {
        await refetch();
        toast.info("Status refreshed. If approved, you'll be redirected.");
        // Force a full page refresh so proxy.ts re-evaluates with the
        // latest session data (session is DB-backed — no cookie cache).
        setTimeout(() => router.refresh(), 300);
    };

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b border-border bg-card">
                <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5">
                        <PhirivoMark className="size-8" />
                        <span className="font-display text-lg font-bold text-primary">
                            Phirivo
                        </span>
                    </Link>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={logout}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <LogOut className="size-4" />
                        Sign out
                    </Button>
                </div>
            </header>

            <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            {isPending && (
                                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/15">
                                    <Clock className="size-6 text-accent" />
                                </div>
                            )}
                            {isRejected && (
                                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-destructive/15">
                                    <XCircle className="size-6 text-destructive" />
                                </div>
                            )}
                            <div>
                                <CardTitle className="text-2xl">
                                    {isPending
                                        ? "Application under review"
                                        : "Application rejected"}
                                </CardTitle>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {isPending
                                        ? "An admin is reviewing your seller application. You'll be able to list items once approved."
                                        : "Your application wasn't approved. You can update your details and submit again."}
                                </p>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-6">
                        {/* Application status bar */}
                        <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
                            <span className="font-medium">Current status</span>
                            {isPending ? (
                                <Badge
                                    variant="secondary"
                                    className="border-accent/30 bg-accent/10 text-accent"
                                >
                                    <Clock className="mr-1 size-3" />
                                    Pending review
                                </Badge>
                            ) : (
                                <Badge
                                    variant="destructive"
                                    className="bg-destructive/10 text-destructive"
                                >
                                    <XCircle className="mr-1 size-3" />
                                    Rejected
                                </Badge>
                            )}
                        </div>

                        {/* Application details */}
                        {isLoadingApp ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="size-5 animate-spin text-muted-foreground" />
                            </div>
                        ) : isApplicationError ? (
                            <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                                Could not load your application status. Use “Check status” to retry.
                            </p>
                        ) : application ? (
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        Business name
                                    </p>
                                    <p className="text-sm">
                                        {application.businessName}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        Business description
                                    </p>
                                    <p className="text-sm">
                                        {application.businessDescription}
                                    </p>
                                </div>
                                {isPending && !application.nidOrDocument && (
                                    <div className="rounded-lg border border-accent/30 bg-accent/5 p-4">
                                        <p className="text-sm">
                                            Upload an identity document before an admin can approve your application.
                                        </p>
                                        <Button
                                            nativeButton={false}
                                            className="mt-3"
                                            render={
                                                <Link href="/dashboard/user/become-seller" />
                                            }
                                        >
                                            Upload document
                                            <ArrowRight className="size-4" />
                                        </Button>
                                    </div>
                                )}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Submitted
                                        </p>
                                        <p className="text-sm">
                                            {formatDate(application.createdAt)}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Reviewed
                                        </p>
                                        <p className="text-sm">
                                            {formatDate(application.reviewedAt)}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No application record found. This is unusual —
                                try refreshing, or contact support.
                            </p>
                        )}

                        {/* Actions */}
                        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                            {isPending && (
                                <Button
                                    variant="outline"
                                    onClick={handleRefresh}
                                    disabled={isRefetching}
                                >
                                    {isRefetching ? (
                                        <Loader2 className="size-4 animate-spin" />
                                    ) : (
                                        <RefreshCw className="size-4" />
                                    )}
                                    Check status
                                </Button>
                            )}

                            {isRejected && (
                                <Link
                                    href="/dashboard/user/become-seller"
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                                >
                                    Submit a new application
                                    <ArrowRight className="size-4" />
                                </Link>
                            )}

                            <Link
                                href="/browse"
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                            >
                                <ShoppingBag className="size-4" />
                                Browse while you wait
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                {/* Info card */}
                <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="space-y-3 p-6">
                        <h3 className="font-display text-base font-semibold">
                            What happens next?
                        </h3>
                        <ol className="space-y-2 text-sm text-muted-foreground">
                            <li className="flex gap-2">
                                <span className="font-semibold text-foreground">
                                    1.
                                </span>
                                An admin reviews your application (usually
                                within 24 hours).
                            </li>
                            <li className="flex gap-2">
                                <span className="font-semibold text-foreground">
                                    2.
                                </span>
                                You&apos;ll get access to the seller dashboard
                                to create listings.
                            </li>
                            <li className="flex gap-2">
                                <span className="font-semibold text-foreground">
                                    3.
                                </span>
                                New listings are reviewed before going live.
                            </li>
                        </ol>
                        <p className="pt-2 text-xs text-muted-foreground">
                            Meanwhile, you can still browse and buy as a regular
                            user.
                        </p>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
