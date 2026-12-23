"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { bffGet, bffPatch, bffPost } from "@/lib/server-api";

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
        address: string;
    };
    createdAt: string;
}

interface Review {
    orderId: string;
}

export default function UserOrderDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;
    const [rating, setRating] = useState("5");
    const [comment, setComment] = useState("");
    const queryClient = useQueryClient();
    const orderQuery = useQuery({
        queryKey: ["orders", "detail", id],
        queryFn: () => bffGet<{ order: Order }>(`/orders/${id}`),
        enabled: Boolean(id),
    });
    const reviewsQuery = useQuery({
        queryKey: ["reviews", "mine"],
        queryFn: () => bffGet<{ reviews: Review[] }>("/reviews/mine"),
        enabled: orderQuery.data?.order.status === "delivered",
    });

    const deliveredMutation = useMutation({
        mutationFn: () =>
            bffPatch<{ order: Order }>(`/orders/${id}/status`, {
                status: "delivered",
            }),
        onSuccess: () => {
            toast.success("Order marked as delivered.");
            void queryClient.invalidateQueries({
                queryKey: ["orders"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const paymentMutation = useMutation({
        mutationFn: () =>
            bffPost<{ url: string }>("/payments/initiate", { orderId: id }),
        onSuccess: (payment) => {
            window.location.href = payment.url;
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const reviewMutation = useMutation({
        mutationFn: () =>
            bffPost<{ review: Review }>("/reviews", {
                orderId: id,
                rating: Number(rating),
                comment,
            }),
        onSuccess: ({ review }) => {
            toast.success("Review submitted.");
            setComment("");
            queryClient.setQueryData<{ reviews: Review[] }>(
                ["reviews", "mine"],
                (current) =>
                    current
                        ? {
                              reviews: [review, ...current.reviews],
                          }
                        : current,
            );
            void queryClient.invalidateQueries({
                queryKey: ["reviews", "mine"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    if (orderQuery.isLoading) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="Order details"
                    description="Review payment status, delivery updates, and shipping information."
                />
                <Skeleton className="h-72 w-full rounded-2xl" />
            </main>
        );
    }
    if (orderQuery.isError || !orderQuery.data?.order) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Buyer workspace"
                    title="Order unavailable"
                    description="This order could not be loaded or is no longer available."
                />
                <div className="flex flex-wrap gap-2">
                    <Button
                        nativeButton={false}
                        variant="outline"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/user/orders" />}
                    >
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        Back to orders
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="h-10 rounded-xl"
                        disabled={orderQuery.isFetching}
                        onClick={() => void orderQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={
                                orderQuery.isFetching
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />
                        Try again
                    </Button>
                </div>
            </main>
        );
    }

    const order = orderQuery.data.order;
    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <DashboardPageHeader
                eyebrow="Buyer workspace"
                title={order.listingTitle}
                description="Review payment status, delivery updates, and shipping information."
            >
                <Button
                    nativeButton={false}
                    variant="outline"
                    size="sm"
                    className="h-10 rounded-xl"
                    render={<Link href="/dashboard/user/orders" />}
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    Back to orders
                </Button>
            </DashboardPageHeader>
            <div className="grid gap-6 lg:grid-cols-[1fr_0.45fr]">
                <section className="rounded-xl border border-border bg-card p-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={order.listingImage || "/file.svg"}
                        alt=""
                        className="aspect-16/8 w-full rounded-lg object-cover"
                    />
                    <div className="mt-5 flex flex-wrap gap-2">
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
                    <p className="mt-4 font-display text-2xl font-bold text-primary tabular-nums">
                        {order.amount.toLocaleString("en-BD")} BDT
                    </p>
                </section>
                <aside className="h-fit rounded-xl border border-border bg-card p-5">
                    <h2 className="font-display font-semibold">Shipping address</h2>
                    <p className="mt-3 text-sm">
                        {order.shippingAddress.name}
                        <br />
                        {order.shippingAddress.phone}
                        <br />
                        {order.shippingAddress.address}
                    </p>
                    {order.paymentStatus !== "paid" &&
                        ["pending", "unpaid"].includes(order.status) && (
                            <Button
                                className="mt-5 w-full"
                                disabled={paymentMutation.isPending}
                                onClick={() => paymentMutation.mutate()}
                            >
                                Pay with Stripe
                            </Button>
                        )}
                    {order.status === "shipped" && (
                        <Button
                            variant="outline"
                            className="mt-5 w-full"
                            disabled={deliveredMutation.isPending}
                            onClick={() => deliveredMutation.mutate()}
                        >
                            Mark as Delivered
                        </Button>
                    )}
                    {order.status === "delivered" && reviewsQuery.isLoading && (
                        <p className="mt-5 text-sm text-muted-foreground">
                            Checking review status...
                        </p>
                    )}
                    {order.status === "delivered" && reviewsQuery.isError && (
                        <p className="mt-5 text-sm text-destructive">
                            Could not check whether this order has already been reviewed.
                        </p>
                    )}
                    {order.status === "delivered" &&
                        reviewsQuery.data?.reviews.some(
                            (review) => review.orderId === id,
                        ) && (
                            <p className="mt-5 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                                You have already reviewed this order.
                            </p>
                        )}
                    {order.status === "delivered" &&
                        reviewsQuery.isSuccess &&
                        !reviewsQuery.data.reviews.some(
                            (review) => review.orderId === id,
                        ) && (
                        <DialogPrimitive.Root>
                            <DialogPrimitive.Trigger
                                render={
                                    <Button className="mt-5 w-full">
                                        Leave a Review
                                    </Button>
                                }
                            />
                            <DialogPrimitive.Portal>
                                <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30" />
                                <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
                                    <h2 className="font-display text-xl font-semibold">
                                        Leave a review
                                    </h2>
                                    <div className="mt-5 space-y-4">
                                        <select
                                            value={rating}
                                            onChange={(event) => setRating(event.target.value)}
                                            className="h-10 w-full rounded-lg border border-border px-3 text-sm"
                                            aria-label="Rating"
                                        >
                                            {[5, 4, 3, 2, 1].map((value) => (
                                                <option key={value} value={value}>
                                                    {value} star{value === 1 ? "" : "s"}
                                                </option>
                                            ))}
                                        </select>
                                        <Textarea
                                            value={comment}
                                            onChange={(event) => setComment(event.target.value)}
                                            placeholder="Share your experience..."
                                            className="min-h-28"
                                        />
                                        <Button
                                            className="w-full"
                                            disabled={
                                                reviewMutation.isPending ||
                                                comment.trim().length < 3
                                            }
                                            onClick={() => reviewMutation.mutate()}
                                        >
                                            {reviewMutation.isPending
                                                ? "Submitting..."
                                                : "Submit Review"}
                                        </Button>
                                    </div>
                                </DialogPrimitive.Popup>
                            </DialogPrimitive.Portal>
                        </DialogPrimitive.Root>
                    )}
                </aside>
            </div>
        </main>
    );
}
