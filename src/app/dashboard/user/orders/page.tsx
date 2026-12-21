"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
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
                        <Card
                            key={order._id}
                            className="grid grid-cols-[80px_1fr] gap-4 rounded-xl p-4 sm:grid-cols-[96px_1fr_auto] sm:items-center"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={order.listingImage || "/file.svg"}
                                alt=""
                                className="aspect-square size-20 rounded-lg object-cover sm:size-24"
                            />
                            <div className="min-w-0">
                                <p className="text-xs text-muted-foreground">
                                    Order #{order._id.slice(-8).toUpperCase()}
                                </p>
                                <h2 className="mt-1 truncate font-display font-semibold">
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
                                className="col-span-2 w-full sm:col-span-1 sm:w-auto"
                            >
                                View Details
                            </Button>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="rounded-xl border-dashed">
                    <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                            <ShoppingBag
                                aria-hidden="true"
                                className="size-5 text-muted-foreground"
                            />
                        </span>
                        <CardTitle className="mt-4 font-display text-xl">
                            No orders yet
                        </CardTitle>
                        <CardDescription className="mt-2 max-w-sm">
                            Listings you purchase will appear here with payment
                            and delivery status.
                        </CardDescription>
                        <Button
                            nativeButton={false}
                            render={<Link href="/browse" />}
                            className="mt-5"
                        >
                            <Search aria-hidden="true" />
                            Browse listings
                        </Button>
                    </CardContent>
                </Card>
            )}
        </main>
    );
}
