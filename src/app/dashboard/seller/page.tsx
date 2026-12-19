"use client";

import Link from "next/link";
import { DollarSign, Package, ShoppingBag, Truck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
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
    const tiles = [
        { label: "My Listings", href: "/dashboard/seller/listings", icon: Package },
        { label: "Create Listing", href: "/dashboard/seller/listings/create", icon: ShoppingBag },
        { label: "My Sales", href: "/dashboard/seller/sales", icon: DollarSign },
        { label: "My Purchases", href: "/dashboard/seller/purchases", icon: Truck },
    ];

    return (
        <main className="space-y-6 p-6">
            <div>
                <p className="text-sm text-muted-foreground">Approved seller dashboard</p>
                <h1 className="font-display text-3xl font-bold">
                    {user?.businessName || user?.name || "Seller"}
                </h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                        <Link key={tile.href} href={tile.href} className="rounded-xl border border-border bg-card p-5 transition hover:border-brand/30 hover:shadow-md">
                            <Icon className="size-5 text-brand" />
                            <h2 className="mt-3 font-display font-bold">{tile.label}</h2>
                        </Link>
                    );
                })}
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
                            <article
                                key={card.label}
                                className="rounded-xl border border-border bg-card p-5"
                            >
                                <p className="text-sm text-muted-foreground">{card.label}</p>
                                <p className="mt-2 font-display text-2xl font-bold">
                                    {card.value}
                                </p>
                            </article>
                        ))}
                    </section>
                    <section className="grid gap-6 lg:grid-cols-2">
                        <article className="rounded-xl border border-border bg-card p-5">
                            <h2 className="font-display text-lg font-bold">Listing status</h2>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {stats.listingStatuses.length ? (
                                    stats.listingStatuses.map((status) => (
                                        <Badge
                                            key={status._id}
                                            variant="outline"
                                            className="capitalize"
                                        >
                                            {status._id}: {status.count}
                                        </Badge>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No listings yet.
                                    </p>
                                )}
                            </div>
                        </article>
                        <article className="rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-display text-lg font-bold">Recent orders</h2>
                                <Link
                                    href="/dashboard/seller/sales"
                                    className="text-sm font-semibold text-brand"
                                >
                                    View all
                                </Link>
                            </div>
                            {stats.recentOrders.length ? (
                                <div className="mt-4 space-y-3">
                                    {stats.recentOrders.map((order) => (
                                        <div
                                            key={order._id}
                                            className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"
                                        >
                                            <div>
                                                <p className="font-medium">{order.listingTitle}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {order.buyerName || "Buyer"} ·{" "}
                                                    {order.amount.toLocaleString("en-BD")} BDT
                                                </p>
                                            </div>
                                            <Badge variant="outline" className="capitalize">
                                                {order.status}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-muted-foreground">
                                    Sales will appear here.
                                </p>
                            )}
                        </article>
                    </section>
                </>
            ) : null}
        </main>
    );
}
