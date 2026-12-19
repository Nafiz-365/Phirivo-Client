"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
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
    const statsQuery = useQuery({
        queryKey: ["dashboard", "user", "stats"],
        queryFn: () =>
            bffGet<{ stats: BuyerDashboardStats }>("/orders/mine/stats"),
    });
    const stats = statsQuery.data?.stats;

    return (
        <main className="space-y-6 p-6">
            <div>
                <p className="text-sm text-muted-foreground">Your account</p>
                <h1 className="font-display text-3xl font-bold">Buyer dashboard</h1>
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
                                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                                    {card.value}
                                </p>
                            </article>
                        ))}
                    </section>
                    <section className="grid gap-6 lg:grid-cols-2">
                        <article className="rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-display text-lg font-semibold">Recent orders</h2>
                                <Link
                                    href="/dashboard/user/orders"
                                    className="text-sm font-semibold text-primary"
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
                                <h2 className="font-display text-lg font-semibold">Recent reviews</h2>
                                <Link
                                    href="/dashboard/user/reviews"
                                    className="text-sm font-semibold text-primary"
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
