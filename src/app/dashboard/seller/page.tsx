"use client";

import Link from "next/link";
import {
    LogOut,
    Plus,
    Package,
    DollarSign,
    Truck,
    BarChart3,
    ArrowRight,
    Loader2,
    Store,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function SellerDashboardPage() {
    const { user, isLoading, logout } = useAuth();

    if (isLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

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
                                    {user.businessName || user.name}
                                </CardTitle>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {user.email}
                                </p>
                            </div>
                            <Badge className="shrink-0 bg-primary text-primary-foreground">
                                <Store className="mr-1 size-3" />
                                Seller
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            Your seller dashboard — create listings, track
                            orders, and manage sales. Features are being built.
                        </p>
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-3">
                            <Package className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                My Listings
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Create, edit, and track your items.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 4
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <DollarSign className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                Sales
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Orders received for your listings.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 6
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <Truck className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                Shipments
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Mark orders as shipped.
                            </p>
                            <p className="mt-2 text-xs font-medium text-muted-foreground/70">
                                Coming in Step 6
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <BarChart3 className="size-5 text-primary" />
                            <CardTitle className="mt-2 text-base">
                                Purchases
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Your own buying activity.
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
                            <Plus className="size-5 text-primary" />
                            <div>
                                <p className="font-semibold">
                                    Ready to list an item?
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Add a listing and it will be reviewed by an
                                    admin before going live.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/dashboard/seller/listings/create"
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                        >
                            New listing
                            <ArrowRight className="size-4" />
                        </Link>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
