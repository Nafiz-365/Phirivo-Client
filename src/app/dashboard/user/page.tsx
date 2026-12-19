"use client";

import Link from "next/link";
import { Heart, Package, Star, ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";

interface BuyerDashboardStats {
    totalOrders: number;
    amountSpent: number;
    wishlistCount: number;
    recentOrders: Array<{
        _id: string;
        listingTitle: string;
        amount: number;
        status: string;
        paymentStatus: string;
    }>;
    recentReviews: Array<{
        _id: string;
        rating: number;
        comment: string;
    }>;
}

export default function UserDashboardPage() {
    const { user } = useAuth();
    const statsQuery = useQuery({
        queryKey: ["dashboard", "user", "stats"],
        queryFn: () =>
            bffGet<{ stats: BuyerDashboardStats }>("/orders/mine/stats"),
    });
    const stats = statsQuery.data?.stats;
    const tiles = [
        { label: "My Orders", description: "Track purchases and payments", href: "/dashboard/user/orders", icon: Package },
        { label: "Wishlist", description: "Saved listings", href: "/dashboard/user/wishlist", icon: Heart },
        { label: "My Reviews", description: "Your seller reviews", href: "/dashboard/user/reviews", icon: Star },
        { label: "Become a Seller", description: "Apply for seller access", href: "/dashboard/user/become-seller", icon: ShoppingBag },
    ];

    return (
        <main className="space-y-6 p-6">
            <div>
                <p className="text-sm text-muted-foreground">Buyer dashboard</p>
                <h1 className="font-display text-3xl font-bold">Welcome, {user?.name || "buyer"}</h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                        <Link key={tile.href} href={tile.href} className="rounded-xl border border-border bg-card p-5 transition hover:border-brand/30 hover:shadow-md">
                            <Icon className="size-5 text-brand" />
                            <h2 className="mt-3 font-display font-bold">{tile.label}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{tile.description}</p>
                        </Link>
                    );
                })}
            </div>
            {statsQuery.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : statsQuery.isError ? (
                <p className="rounded-xl border border-destructive/20 p-5 text-sm text-destructive">
                    Could not load your dashboard statistics.
                </p>
            ) : stats ? (
                <>
                    <section className="grid gap-4 sm:grid-cols-3">
                        {[
                            { label: "Total orders", value: stats.totalOrders },
                            {
                                label: "Amount spent",
                                value: `${stats.amountSpent.toLocaleString("en-BD")} BDT`,
                            },
                            { label: "Saved listings", value: stats.wishlistCount },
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
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-display text-lg font-bold">Recent orders</h2>
                                <Link
                                    href="/dashboard/user/orders"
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
                                    Your orders will appear here.
                                </p>
                            )}
                        </article>
                        <article className="rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-display text-lg font-bold">Recent reviews</h2>
                                <Link
                                    href="/dashboard/user/reviews"
                                    className="text-sm font-semibold text-brand"
                                >
                                    View all
                                </Link>
                            </div>
                            {stats.recentReviews.length ? (
                                <div className="mt-4 space-y-3">
                                    {stats.recentReviews.map((review) => (
                                        <div
                                            key={review._id}
                                            className="border-t border-border pt-3"
                                        >
                                            <Badge variant="secondary">{review.rating}/5</Badge>
                                            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                                {review.comment}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-muted-foreground">
                                    Your reviews will appear here.
                                </p>
                            )}
                        </article>
                    </section>
                </>
            ) : null}
        </main>
    );
}
