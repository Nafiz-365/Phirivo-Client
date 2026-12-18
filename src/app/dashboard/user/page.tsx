"use client";

import Link from "next/link";
import {
    LogOut,
    ShoppingBag,
    Package,
    Heart,
    Star,
    ArrowRight,
    Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function UserDashboardPage() {
    const { user, isLoading, logout } = useAuth();

    if (isLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const isSellerApproved =
        user.role === "seller" && user.sellerStatus === "approved";
    const isSellerPending =
        user.role === "seller" && user.sellerStatus !== "approved";
    const isAdmin = user.role === "admin";

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b border-border bg-card">
                <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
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

            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
                <Card>
                    <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <CardTitle className="text-2xl">
                                    Welcome, {user.name}
                                </CardTitle>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {user.email}
                                </p>
                            </div>
                            <Badge variant="secondary" className="shrink-0">
                                Buyer
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Your buyer dashboard — track orders, wishlist, and
                            reviews here. Features are being built.
                        </p>

                        {isSellerPending && (
                            <Link
                                href="/dashboard/seller/pending"
                                className="flex items-center justify-between gap-3 rounded-lg border border-accent/30 bg-accent/10 p-3 text-sm transition-colors hover:bg-accent/15"
                            >
                                <div>
                                    <p className="font-medium text-foreground">
                                        Your seller application is under review
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Click to see the status
                                    </p>
                                </div>
                                <ArrowRight className="size-4 text-accent" />
                            </Link>
                        )}

                        {isSellerApproved && (
                            <Link
                                href="/dashboard/seller"
                                className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm transition-colors hover:bg-primary/10"
                            >
                                <div>
                                    <p className="font-medium text-foreground">
                                        You&apos;re an approved seller
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Manage your listings and sales
                                    </p>
                                </div>
                                <ArrowRight className="size-4 text-primary" />
                            </Link>
                        )}

                        {isAdmin && (
                            <Link
                                href="/dashboard/admin"
                                className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm transition-colors hover:bg-primary/10"
                            >
                                <div>
                                    <p className="font-medium text-foreground">
                                        Admin access
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Go to the admin dashboard
                                    </p>
                                </div>
                                <ArrowRight className="size-4 text-primary" />
                            </Link>
                        )}
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-3">
                            <Package className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                My Orders
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Track purchases, download receipts, and mark
                                orders as delivered.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 6
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <Heart className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                Wishlist
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Items you&apos;ve saved for later.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 4
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <Star className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                My Reviews
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Reviews you&apos;ve left for sellers.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 6
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card className="bg-primary/5">
                    <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:justify-between sm:text-left">
                        <div className="flex items-center gap-3">
                            <ShoppingBag className="size-5 text-primary" />
                            <div>
                                <p className="font-semibold">
                                    Ready to find something?
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Browse pre-owned goods from verified
                                    sellers.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/browse"
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                        >
                            Browse listings
                            <ArrowRight className="size-4" />
                        </Link>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
