"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Eye, PackageOpen, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
import { bffDelete, bffGet } from "@/lib/server-api";
import type { Listing, ListingListResponse } from "@/lib/listings";

export default function SellerListingsPage() {
    const queryClient = useQueryClient();
    const listingsQuery = useQuery({
        queryKey: ["listings", "mine"],
        queryFn: () =>
            bffGet<ListingListResponse>("/listings/mine?limit=50"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) =>
            bffDelete<{ listing: Listing }>(`/listings/${id}`),
        onSuccess: () => {
            toast.success("Listing removed.");
            void queryClient.invalidateQueries({
                queryKey: ["listings", "mine"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <p className="text-sm text-muted-foreground">Seller inventory</p>
                    <h1 className="font-display text-3xl font-bold">My Listings</h1>
                </div>
                <Button
                    nativeButton={false}
                    render={<Link href="/dashboard/seller/listings/create" />}
                >
                    <Plus />
                    Create Listing
                </Button>
            </div>

            {listingsQuery.isLoading ? (
                <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : listingsQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                    Could not load your listings.
                </div>
            ) : listingsQuery.data?.listings.length ? (
                <div className="grid gap-4">
                    {listingsQuery.data.listings.map((listing) => (
                        <Card
                            key={listing._id}
                            className="grid grid-cols-[80px_1fr] gap-4 rounded-xl p-4 sm:grid-cols-[96px_1fr_auto] sm:items-center"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={listing.images?.[0] || "/file.svg"}
                                alt=""
                                className="aspect-square size-20 rounded-lg object-cover sm:size-24"
                            />
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="truncate font-display text-lg font-semibold">
                                        {listing.title}
                                    </h2>
                                    <Badge
                                        variant={
                                            listing.status === "approved"
                                                ? "secondary"
                                                : listing.status === "rejected"
                                                  ? "destructive"
                                                  : "outline"
                                        }
                                        className="capitalize"
                                    >
                                        {listing.status}
                                    </Badge>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {listing.price.toLocaleString("en-BD")} BDT ·{" "}
                                    {listing.category?.name || "Uncategorized"}
                                </p>
                                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                    <Eye className="size-3" />
                                    {listing.views} views
                                </p>
                                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                    <CalendarDays className="size-3" />
                                    {new Date(listing.createdAt).toLocaleDateString(
                                        "en-US",
                                        {
                                            year: "numeric",
                                            month: "short",
                                            day: "numeric",
                                        },
                                    )}
                                </p>
                            </div>
                            <div className="col-span-2 flex gap-2 sm:col-span-1 sm:flex-col sm:items-end sm:justify-center">
                                <Button
                                    nativeButton={false}
                                    variant="outline"
                                    size="sm"
                                    render={
                                        <Link
                                            href={`/dashboard/seller/listings/${listing._id}/edit`}
                                        />
                                    }
                                >
                                    Edit
                                </Button>
                                <DialogPrimitive.Root>
                                    <DialogPrimitive.Trigger
                                        render={
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                            >
                                                <Trash2 />
                                                Remove
                                            </Button>
                                        }
                                    />
                                    <DialogPrimitive.Portal>
                                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30" />
                                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
                                            <h2 className="font-display text-xl font-semibold">
                                                Remove this listing?
                                            </h2>
                                            <p className="mt-2 text-sm text-muted-foreground">
                                                This soft-deletes the listing. Existing
                                                order history will remain intact.
                                            </p>
                                            <div className="mt-6 flex justify-end gap-2">
                                                <DialogPrimitive.Close
                                                    render={
                                                        <Button variant="outline">
                                                            Cancel
                                                        </Button>
                                                    }
                                                />
                                                <Button
                                                    variant="destructive"
                                                    disabled={deleteMutation.isPending}
                                                    onClick={() =>
                                                        deleteMutation.mutate(
                                                            listing._id,
                                                        )
                                                    }
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </DialogPrimitive.Popup>
                                    </DialogPrimitive.Portal>
                                </DialogPrimitive.Root>
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="rounded-xl border-dashed">
                    <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                        <PackageOpen
                            aria-hidden="true"
                            className="size-6 text-muted-foreground"
                        />
                        <CardTitle className="mt-4 font-display text-xl">
                            No listings yet
                        </CardTitle>
                        <CardDescription className="mt-2 max-w-sm">
                            Create your first listing for admin review.
                        </CardDescription>
                        <Button
                            nativeButton={false}
                            render={
                                <Link href="/dashboard/seller/listings/create" />
                            }
                            className="mt-5"
                        >
                            <Plus aria-hidden="true" />
                            Create listing
                        </Button>
                    </CardContent>
                </Card>
            )}
        </main>
    );
}
