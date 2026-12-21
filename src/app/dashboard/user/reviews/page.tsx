"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Star } from "lucide-react";
import { bffGet } from "@/lib/server-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface Review {
    _id: string;
    rating: number;
    comment: string;
    createdAt: string;
}

export default function UserReviewsPage() {
    const reviewsQuery = useQuery({
        queryKey: ["reviews", "mine"],
        queryFn: () => bffGet<{ reviews: Review[] }>("/reviews/mine"),
    });

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">Buyer activity</p>
                    <h1 className="font-display text-3xl font-bold">My Reviews</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Feedback shared for delivered purchases.
                    </p>
                </div>
                <Button
                    nativeButton={false}
                    variant="outline"
                    render={<Link href="/dashboard/user/orders" />}
                    className="w-full sm:w-auto"
                >
                    View orders
                </Button>
            </div>
            {reviewsQuery.isLoading ? (
                <Skeleton className="h-48 w-full" />
            ) : reviewsQuery.isError ? (
                <Card className="rounded-xl border-destructive/20">
                    <CardContent className="p-6 text-sm text-destructive">
                        Could not load reviews.
                    </CardContent>
                </Card>
            ) : reviewsQuery.data?.reviews.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {reviewsQuery.data.reviews.map((review) => (
                        <Card key={review._id} className="rounded-xl">
                            <CardContent className="p-5">
                                <Badge variant="secondary">
                                    {review.rating}/5
                                </Badge>
                                <p className="mt-3 text-sm leading-6">
                                    {review.comment}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="rounded-xl border-dashed">
                    <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                            <Star
                                aria-hidden="true"
                                className="size-5 text-muted-foreground"
                            />
                        </span>
                        <CardTitle className="mt-4 font-display text-xl">
                            No reviews yet
                        </CardTitle>
                        <CardDescription className="mt-2 max-w-sm">
                            Reviews become available after an order is delivered.
                        </CardDescription>
                        <Button
                            nativeButton={false}
                            render={<Link href="/dashboard/user/orders" />}
                            className="mt-5"
                        >
                            View orders
                        </Button>
                    </CardContent>
                </Card>
            )}
        </main>
    );
}
