"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet, bffPatch } from "@/lib/server-api";

interface Order {
    _id: string;
    listingTitle: string;
    listingImage: string;
    amount: number;
    status: string;
    paymentStatus: string;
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
                queryKey: ["orders", "sales"],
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
                                <h2 className="font-display font-bold">
                                    {order.listingTitle}
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {order.amount.toLocaleString("en-BD")} BDT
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
                                >
                                    Mark Shipped
                                </Button>
                            )}
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-12 text-center">
                    <h2 className="font-display text-xl font-bold">No sales yet</h2>
                </div>
            )}
        </main>
    );
}
