"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ShoppingBag, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet, bffPatch } from "@/lib/server-api";

interface Order {
    _id: string;
    listingTitle: string;
    listingImage: string;
    amount: number;
    status: string;
    paymentStatus: string;
    shippingAddress: {
        name: string;
        phone: string;
    };
}

export default function SellerSalesPage() {
    const queryClient = useQueryClient();
    const salesQuery = useQuery({
        queryKey: ["orders", "sales"],
        queryFn: () => bffGet<{ orders: Order[] }>("/orders/sales"),
    });

    const shippedMutation = useMutation({
        mutationFn: (id: string) =>
            bffPatch<{ order: Order }>(`/orders/${id}/status`, {
                status: "shipped",
            }),
        onSuccess: () => {
            toast.success("Order marked as shipped.");
            void queryClient.invalidateQueries({
                queryKey: ["orders"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Seller activity</p>
                <h1 className="font-display text-3xl font-bold">My Sales</h1>
            </div>
            {salesQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
            ) : salesQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                    Could not load sales.
                </div>
            ) : salesQuery.data?.orders.length ? (
                <div className="grid gap-4">
                    {salesQuery.data.orders.map((order) => (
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
                            <div>
                                <h2 className="font-display font-semibold">
                                    {order.listingTitle}
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {order.amount.toLocaleString("en-BD")} BDT
                                </p>
                                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                    <UserRound className="size-3" />
                                    {order.shippingAddress.name} ·{" "}
                                    {order.shippingAddress.phone}
                                </p>
                                <div className="mt-2 flex gap-2">
                                    <Badge variant="outline" className="capitalize">
                                        {order.status}
                                    </Badge>
                                    <Badge variant="secondary" className="capitalize">
                                        {order.paymentStatus}
                                    </Badge>
                                </div>
                            </div>
                            {order.status === "confirmed" && (
                                <Button
                                    size="sm"
                                    disabled={shippedMutation.isPending}
                                    onClick={() => shippedMutation.mutate(order._id)}
                                    className="col-span-2 w-full sm:col-span-1 sm:w-auto"
                                >
                                    Mark Shipped
                                </Button>
                            )}
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="rounded-xl border-dashed">
                    <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                        <ShoppingBag
                            aria-hidden="true"
                            className="size-6 text-muted-foreground"
                        />
                        <CardTitle className="mt-4 font-display text-xl">
                            No sales yet
                        </CardTitle>
                        <CardDescription className="mt-2 max-w-sm">
                            Paid orders for your listings will appear here.
                        </CardDescription>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            render={
                                <Link href="/dashboard/seller/listings" />
                            }
                            className="mt-5"
                        >
                            View listings
                        </Button>
                    </CardContent>
                </Card>
            )}
        </main>
    );
}
