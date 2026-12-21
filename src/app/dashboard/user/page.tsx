"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ShoppingBag, Star } from "lucide-react";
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
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">Your account</p>
                    <h1 className="font-display text-3xl font-bold">
                        Buyer dashboard
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                        Track purchases, saved listings, and reviews from one place.
                    </p>
                </div>
                <Button
                    nativeButton={false}
                    render={<Link href="/browse" />}
                    className="w-full sm:w-auto"
                >
                    <Search aria-hidden="true" />
                    Browse listings
                </Button>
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
                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                            { label: "Total orders", value: stats.totalOrders },
                            {
                                label: "Amount spent",
                                value: `${stats.amountSpent.toLocaleString("en-BD")} BDT`,
                            },
                            { label: "Saved listings", value: stats.wishlistCount },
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
                                <div>
                                    <CardTitle className="font-display text-lg">
                                        Recent orders
                                    </CardTitle>
                                    <CardDescription>
                                        Your latest marketplace purchases
                                    </CardDescription>
                                </div>
                                <CardAction>
                                    <Link
                                        href="/dashboard/user/orders"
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
                                    <div className="flex flex-col items-start rounded-lg bg-muted/50 p-4">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-5 text-muted-foreground"
                                        />
                                        <p className="mt-3 text-sm font-medium">
                                            No orders yet
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Your purchases will appear here.
                                        </p>
                                        <Button
                                            nativeButton={false}
                                            variant="outline"
                                            size="sm"
                                            render={<Link href="/browse" />}
                                            className="mt-4"
                                        >
                                            Browse listings
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                        <Card className="rounded-xl">
                            <CardHeader>
                                <div>
                                    <CardTitle className="font-display text-lg">
                                        Recent reviews
                                    </CardTitle>
                                    <CardDescription>
                                        Feedback you have shared
                                    </CardDescription>
                                </div>
                                <CardAction>
                                    <Link
                                        href="/dashboard/user/reviews"
                                        className="text-sm font-semibold text-primary"
                                    >
                                        View all
                                    </Link>
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                {stats.recentReviews.length ? (
                                    <div className="space-y-3">
                                        {stats.recentReviews.map((review) => (
                                            <div
                                                key={review._id}
                                                className="border-t border-border pt-3 first:border-t-0 first:pt-0"
                                            >
                                                <Badge variant="secondary">
                                                    {review.rating}/5
                                                </Badge>
                                                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                                    {review.comment}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-start rounded-lg bg-muted/50 p-4">
                                        <Star
                                            aria-hidden="true"
                                            className="size-5 text-muted-foreground"
                                        />
                                        <p className="mt-3 text-sm font-medium">
                                            No reviews yet
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Reviews appear after a delivered order.
                                        </p>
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
