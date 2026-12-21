"use client";

import Link from "next/link";
import { PackageOpen, Plus, ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";

interface SellerDashboardStats {
    totalListings: number;
    listingStatuses: Array<{ _id: string; count: number }>;
    totalOrders: number;
    totalRevenue: number;
    pendingShipments: number;
    recentOrders: Array<{
        _id: string;
        listingTitle: string;
        amount: number;
        status: string;
        paymentStatus: string;
        buyerName?: string;
    }>;
}

export default function SellerDashboardPage() {
    const { user } = useAuth();
    const statsQuery = useQuery({
        queryKey: ["dashboard", "seller", "stats"],
        queryFn: () =>
            bffGet<{ stats: SellerDashboardStats }>("/orders/sales/stats"),
    });
    const stats = statsQuery.data?.stats;

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">Approved seller dashboard</p>
                    <h1 className="font-display text-3xl font-bold">
                        {user?.businessName || user?.name || "Seller"}
                    </h1>
                </div>
                <Button
                    nativeButton={false}
                    size="sm"
                    variant="accent"
                    render={<Link href="/dashboard/seller/listings/create" />}
                >
                    <Plus aria-hidden="true" />
                    Create listing
                </Button>
            </div>
            {statsQuery.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : statsQuery.isError ? (
                <p className="rounded-xl border border-destructive/20 p-5 text-sm text-destructive">
                    Could not load your seller statistics.
                </p>
            ) : stats ? (
                <>
                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            { label: "Total listings", value: stats.totalListings },
                            { label: "Orders received", value: stats.totalOrders },
                            {
                                label: "Sales revenue",
                                value: `${stats.totalRevenue.toLocaleString("en-BD")} BDT`,
                            },
                            { label: "Pending shipments", value: stats.pendingShipments },
                        ].map((card) => (
                            <Card
                                key={card.label}
                                className="rounded-xl"
                            >
                                <CardHeader>
                                    <CardDescription>{card.label}</CardDescription>
                                    <CardTitle className="font-display text-3xl font-bold tabular-nums">
                                        {card.value}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        ))}
                    </section>
                    <section className="grid gap-4 lg:grid-cols-2">
                        <Card className="rounded-xl">
                            <CardHeader>
                                <CardTitle className="font-display text-lg">
                                    Listing status
                                </CardTitle>
                                <CardDescription>
                                    Inventory by moderation state
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {stats.listingStatuses.length ? (
                                    <div className="flex flex-wrap gap-2">
                                        {stats.listingStatuses.map((status) => (
                                            <Badge
                                                key={status._id}
                                                variant="outline"
                                                className="capitalize"
                                            >
                                                {status._id}: {status.count}
                                            </Badge>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-4">
                                        <PackageOpen
                                            aria-hidden="true"
                                            className="size-5 text-muted-foreground"
                                        />
                                        <div>
                                            <p className="text-sm font-medium">
                                                No listings yet
                                            </p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Create your first listing for admin
                                                review.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                        <Card className="rounded-xl">
                            <CardHeader>
                                <CardTitle className="font-display text-lg">
                                    Recent orders
                                </CardTitle>
                                <CardDescription>
                                    Orders received for your listings
                                </CardDescription>
                                <CardAction>
                                    <Link
                                        href="/dashboard/seller/sales"
                                        className="text-sm font-semibold text-primary"
                                    >
                                        View all
                                    </Link>
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                {stats.recentOrders.length ? (
                                    <div className="space-y-3">
                                        {stats.recentOrders.map((order) => (
                                            <div
                                                key={order._id}
                                                className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 first:border-t-0 first:pt-0"
                                            >
                                                <div>
                                                    <p className="font-medium">
                                                        {order.listingTitle}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {order.buyerName || "Buyer"} ·{" "}
                                                        {order.amount.toLocaleString(
                                                            "en-BD",
                                                        )}{" "}
                                                        BDT
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className="capitalize"
                                                >
                                                    {order.status}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-4">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-5 text-muted-foreground"
                                        />
                                        <div>
                                            <p className="text-sm font-medium">
                                                No sales yet
                                            </p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Orders will appear here after a
                                                buyer purchases a listing.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </section>
                </>
            ) : null}
        </main>
    );
}
