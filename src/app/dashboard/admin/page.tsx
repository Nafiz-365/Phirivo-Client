"use client";

import Link from "next/link";
import {
    LogOut,
    Users,
    Store,
    Package,
    ShoppingCart,
    DollarSign,
    Star,
    Shield,
    ArrowRight,
    Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function AdminDashboardPage() {
    const { user, isLoading, logout } = useAuth();

    if (isLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const tiles = [
        {
            icon: Users,
            label: "Users",
            description: "View, search, ban or promote user accounts.",
            href: "/dashboard/admin/users",
        },
        {
            icon: Store,
            label: "Sellers",
            description: "Review pending seller applications.",
            href: "/dashboard/admin/sellers",
        },
        {
            icon: Package,
            label: "Listings",
            description: "Moderate, approve, and feature listings.",
            href: "/dashboard/admin/listings",
        },
        {
            icon: ShoppingCart,
            label: "Orders",
            description: "View all platform orders and handle refunds.",
            href: "/dashboard/admin/orders",
        },
        {
            icon: DollarSign,
            label: "Transactions",
            description: "Payment history and revenue monitoring.",
            href: "/dashboard/admin/transactions",
        },
        {
            icon: Star,
            label: "Reviews",
            description: "Review, moderate, and remove abusive reviews.",
            href: "/dashboard/admin/reviews",
        },
    ];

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
                                    Admin console
                                </CardTitle>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Signed in as {user.name} ({user.email})
                                </p>
                            </div>
                            <Badge className="shrink-0 bg-primary text-primary-foreground">
                                <Shield className="mr-1 size-3" />
                                Admin
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            Manage every part of the Phirivo marketplace.
                            Dashboard stats, aggregations, and admin management
                            pages are being built.
                        </p>
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {tiles.map((tile) => {
                        const Icon = tile.icon;
                        return (
                            <Link
                                key={tile.href}
                                href={tile.href}
                                className="group block rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/30 hover:shadow-md"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <Icon className="size-5 text-primary" />
                                    <ArrowRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                                </div>
                                <p className="font-display text-base font-semibold">
                                    {tile.label}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {tile.description}
                                </p>
                                <p className="mt-3 text-xs font-medium text-muted-foreground/70">
                                    Coming in Step 5
                                </p>
                            </Link>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}
