"use client";

import { useQuery } from "@tanstack/react-query";
import { bffGet } from "@/lib/server-api";
import { Badge } from "@/components/ui/badge";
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
        <main className="space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">My Reviews</h1>
            {reviewsQuery.isLoading ? (
                <Skeleton className="h-48 w-full" />
            ) : reviewsQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-destructive">
                    Could not load reviews.
                </div>
            ) : reviewsQuery.data?.reviews.length ? (
                <div className="grid gap-4">
                    {reviewsQuery.data.reviews.map((review) => (
                        <article key={review._id} className="rounded-xl border border-border bg-card p-5">
                            <Badge variant="secondary">{review.rating}/5</Badge>
                            <p className="mt-3 text-sm leading-6">{review.comment}</p>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-12 text-center">
                    <p className="text-sm text-muted-foreground">You have not submitted any reviews yet.</p>
                </div>
            )}
        </main>
    );
}
