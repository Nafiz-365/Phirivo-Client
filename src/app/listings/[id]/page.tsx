"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ArrowRight, MapPin, ShieldCheck, Store } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ListingCard } from "@/components/common/ListingCard";
import { fetchListing } from "@/lib/listings";
import { getInitials } from "@/lib/profile";
import { bffPost } from "@/lib/server-api";
import { fetchShop } from "@/lib/shops";
import { useAuth } from "@/context/AuthContext";

export default function ListingDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { isAuthenticated } = useAuth();
    const id = params.id;
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const listingQuery = useQuery({
        queryKey: ["listings", "detail", id],
        queryFn: () => fetchListing(id),
        enabled: Boolean(id),
    });
    const listing = listingQuery.data;
    const shopSlug = listing?.seller?.shopSlug || null;
    const shopQuery = useQuery({
        queryKey: ["shops", shopSlug, "related", id],
        queryFn: () => fetchShop(shopSlug as string, { limit: 8 }),
        enabled: Boolean(shopSlug),
        staleTime: 60_000,
    });
    const moreFromSeller =
        shopQuery.data?.listings
            .filter((item) => item._id !== id)
            .slice(0, 4) ?? [];

    const checkoutMutation = useMutation({
        mutationFn: async () => {
            const orderResult = await bffPost<{ order: { _id: string } }>(
                "/orders",
                {
                    listingId: id,
                    shippingAddress: { name, phone, address },
                },
            );
            const paymentResult = await bffPost<{ url: string }>(
                "/payments/initiate",
                { orderId: orderResult.order._id },
            );
            return paymentResult;
        },
        onSuccess: (payment) => {
            window.location.href = payment.url;
        },
        onError: (error: Error) => toast.error(error.message),
    });

    function openCheckout() {
        if (!isAuthenticated) {
            router.push(`/login?callbackUrl=/listings/${id}`);
            return;
        }
        document
            .querySelector<HTMLButtonElement>("[data-buy-trigger]")
            ?.click();
    }

    if (listingQuery.isLoading) {
        return (
            <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
                    <Skeleton className="aspect-4/3 w-full" />
                    <div className="space-y-4">
                        <Skeleton className="h-8 w-3/4" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                </div>
            </main>
        );
    }

    if (listingQuery.isError || !listing) {
        return (
            <main className="mx-auto max-w-2xl px-4 py-20 text-center">
                <h1 className="font-display text-3xl font-bold">Listing unavailable</h1>
                <p className="mt-3 text-muted-foreground">
                    This listing may have been removed or is not approved yet.
                </p>
                <Button
                    nativeButton={false}
                    render={<Link href="/browse" />}
                    className="mt-6"
                >
                    Browse Listings
                </Button>
            </main>
        );
    }

    const sellerName =
        listing.seller?.businessName ||
        listing.seller?.name ||
        "Phirivo Seller";

    return (
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={listing.images?.[0] || "/file.svg"}
                        alt={listing.title}
                        className="aspect-4/3 w-full object-cover"
                    />
                    {listing.images?.length > 1 && (
                        <div className="grid grid-cols-4 gap-2 p-3">
                            {listing.images.slice(1, 5).map((image, index) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    key={`${image}-${index}`}
                                    src={image}
                                    alt=""
                                    className="aspect-square rounded-lg object-cover"
                                />
                            ))}
                        </div>
                    )}
                </div>

                <aside className="h-fit rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary">
                            {listing.category?.name || "Uncategorized"}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                            {listing.condition.replace("-", " ")}
                        </Badge>
                    </div>
                    <h1 className="mt-4 font-display text-3xl font-bold">
                        {listing.title}
                    </h1>
                    <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="size-4" />
                        {listing.location}
                    </p>
                    <p className="mt-5 font-display text-3xl font-medium text-primary">
                        {listing.price.toLocaleString("en-BD")} BDT
                    </p>
                    {isAuthenticated ? (
                        <DialogPrimitive.Root>
                            <DialogPrimitive.Trigger
                                data-buy-trigger
                                render={
                                    <Button className="mt-6 w-full" size="lg" variant="accent">
                                        Buy Now
                                    </Button>
                                }
                            />
                            <DialogPrimitive.Portal>
                                <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30" />
                                <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
                                    <h2 className="font-display text-xl font-semibold">
                                        Shipping details
                                    </h2>
                                    <div className="mt-5 space-y-4">
                                        <Input
                                            value={name}
                                            onChange={(event) => setName(event.target.value)}
                                            placeholder="Full name"
                                            aria-label="Full name"
                                        />
                                        <Input
                                            value={phone}
                                            onChange={(event) => setPhone(event.target.value)}
                                            placeholder="Phone number"
                                            aria-label="Phone number"
                                        />
                                        <Textarea
                                            value={address}
                                            onChange={(event) => setAddress(event.target.value)}
                                            placeholder="Full shipping address"
                                            aria-label="Full shipping address"
                                            className="min-h-24"
                                        />
                                        <Button
                                            className="w-full"
                                            size="lg"
                                            variant="accent"
                                            disabled={
                                                checkoutMutation.isPending ||
                                                name.trim().length < 2 ||
                                                phone.trim().length < 6 ||
                                                address.trim().length < 10
                                            }
                                            onClick={() => checkoutMutation.mutate()}
                                        >
                                            {checkoutMutation.isPending
                                                ? "Preparing checkout..."
                                                : "Continue to Stripe"}
                                        </Button>
                                    </div>
                                </DialogPrimitive.Popup>
                            </DialogPrimitive.Portal>
                        </DialogPrimitive.Root>
                    ) : (
                        <Button
                            className="mt-6 w-full"
                            size="lg"
                            variant="accent"
                            onClick={openCheckout}
                        >
                            Buy Now
                        </Button>
                    )}
                    <div className="mt-5 border-t border-border pt-5">
                        <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                            Sold by
                        </p>
                        <div className="mt-2 rounded-xl border border-border/70 bg-muted/20 p-3">
                            <div className="flex items-start gap-3">
                                <Avatar className="size-11 shrink-0 rounded-xl">
                                    {listing.seller?.image && (
                                        <AvatarImage
                                            src={listing.seller.image}
                                            alt=""
                                        />
                                    )}
                                    <AvatarFallback className="rounded-xl text-sm font-semibold">
                                        {getInitials(sellerName, "S")}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                                        <ShieldCheck
                                            aria-hidden="true"
                                            className="size-4 shrink-0 text-primary"
                                        />
                                        <span className="truncate">
                                            {sellerName}
                                        </span>
                                    </p>
                                    {listing.seller?.shopTagline ? (
                                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                            {listing.seller.shopTagline}
                                        </p>
                                    ) : listing.seller
                                          ?.businessDescription ? (
                                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                            {
                                                listing.seller
                                                    .businessDescription
                                            }
                                        </p>
                                    ) : null}
                                    {listing.seller?.shopLocation && (
                                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                                            <MapPin
                                                aria-hidden="true"
                                                className="size-3 shrink-0"
                                            />
                                            <span className="truncate">
                                                {listing.seller.shopLocation}
                                            </span>
                                        </p>
                                    )}
                                </div>
                            </div>
                            {shopSlug && (
                                <Button
                                    nativeButton={false}
                                    variant="outline"
                                    size="sm"
                                    className="mt-3 h-9 w-full rounded-xl"
                                    render={<Link href={`/shops/${shopSlug}`} />}
                                >
                                    <Store
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    Visit shop
                                </Button>
                            )}
                        </div>
                    </div>
                </aside>
            </div>

            <section className="mt-8 max-w-3xl">
                <h2 className="font-display text-xl font-semibold">Description</h2>
                <p className="mt-3 whitespace-pre-wrap leading-7 text-muted-foreground">
                    {listing.description}
                </p>
            </section>

            {shopSlug && moreFromSeller.length > 0 && (
                <section className="mt-10">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                Same shop
                            </p>
                            <h2 className="mt-0.5 font-display text-xl font-semibold">
                                More from {sellerName}
                            </h2>
                        </div>
                        <Link
                            href={`/shops/${shopSlug}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        >
                            Visit shop
                            <ArrowRight
                                aria-hidden="true"
                                className="size-3.5"
                            />
                        </Link>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                        {moreFromSeller.map((item) => (
                            <ListingCard key={item._id} listing={item} />
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}
