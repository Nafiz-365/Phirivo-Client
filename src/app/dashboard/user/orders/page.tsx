"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet } from "@/lib/server-api";

interface Order {
    _id: string;
    listingTitle: string;
    listingImage: string;
    amount: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
}

export default function UserOrdersPage() {
    const ordersQuery = useQuery({
        queryKey: ["orders", "mine"],
        queryFn: () => bffGet<{ orders: Order[] }>("/orders/mine"),
    });

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Buyer activity</p>
                <h1 className="font-display text-3xl font-bold">My Orders</h1>
            </div>
            {ordersQuery.isLoading ? (
                <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : ordersQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                    Could not load your orders.
                </div>
            ) : ordersQuery.data?.orders.length ? (
                <div className="grid gap-4">
                    {ordersQuery.data.orders.map((order) => (
                        <article
                            key={order._id}
                            className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-[88px_1fr_auto]"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={order.listingImage || "/file.svg"}
                                alt=""
                                className="aspect-square w-full rounded-lg object-cover"
                            />
                            <div>
                                <h2 className="font-display font-semibold">
                                    {order.listingTitle}
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {order.amount.toLocaleString("en-BD")} BDT
                                </p>
                                <div className="mt-2 flex gap-2">
                                    <Badge variant="outline" className="capitalize">
                                        {order.status}
                                    </Badge>
                                    <Badge
                                        variant={
                                            order.paymentStatus === "paid"
                                                ? "secondary"
                                                : "destructive"
                                        }
                                        className="capitalize"
                                    >
                                        {order.paymentStatus}
                                    </Badge>
                                </div>
                            </div>
                            <Button
                                nativeButton={false}
                                variant="outline"
                                size="sm"
                                render={
                                    <Link href={`/dashboard/user/orders/${order._id}`} />
                                }
                            >
                                View Details
                            </Button>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-12 text-center">
                    <h2 className="font-display text-xl font-semibold">No orders yet</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Listings you purchase will appear here.
                    </p>
                </div>
            )}
        </main>
    );
}
