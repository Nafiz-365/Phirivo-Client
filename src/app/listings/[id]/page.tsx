"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
    ArrowRight,
    ChevronRight,
    Home,
    PackageX,
    Store,
} from "lucide-react";
import { ListingCard } from "@/components/common/ListingCard";
import {
    ListingCheckoutDialog,
    type CheckoutFields,
} from "@/components/listings/ListingCheckoutDialog";
import { ListingGallery } from "@/components/listings/ListingGallery";
import { ListingMobileBuyBar } from "@/components/listings/ListingMobileBuyBar";
import { ListingPurchaseCard } from "@/components/listings/ListingPurchaseCard";
import { ListingReviews } from "@/components/listings/ListingReviews";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { fetchListing } from "@/lib/listings";
import { fetchShop } from "@/lib/shops";

export default function ListingDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const {
        user,
        isAuthenticated,
        isLoading: isAuthLoading,
    } = useAuth();
    const id = params.id;
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [checkoutFields, setCheckoutFields] = useState<CheckoutFields>({
        name: "",
        phone: "",
        address: "",
    });
    const [scrolledPastListingId, setScrolledPastListingId] = useState<
        string | null
    >(null);
    const buyAnchorRef = useRef<HTMLDivElement | null>(null);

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

    const activeListingId = listing?._id;
    const showMobileBuyBar = Boolean(
        activeListingId &&
            listing?.status === "approved" &&
            scrolledPastListingId === activeListingId,
    );

    useEffect(() => {
        const target = buyAnchorRef.current;
        if (!target || !activeListingId) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                const isPast =
                    !entry.isIntersecting &&
                    entry.boundingClientRect.top < 0;
                setScrolledPastListingId(
                    isPast ? activeListingId : null,
                );
            },
            { threshold: 0 },
        );
        observer.observe(target);
        return () => observer.disconnect();
    }, [activeListingId]);

    useEffect(() => {
        if (!showMobileBuyBar) return;
        const root = document.documentElement;
        root.dataset.mobileBuyBar = "true";
        return () => {
            delete root.dataset.mobileBuyBar;
        };
    }, [showMobileBuyBar]);

    function openCheckout() {
        if (isAuthLoading) return;
        if (!isAuthenticated) {
            router.push(`/login?callbackUrl=/listings/${id}`);
            return;
        }
        setCheckoutFields((current) => ({
            name: current.name === "" ? (user?.name ?? "") : current.name,
            phone: current.phone === "" ? (user?.phone ?? "") : current.phone,
            address:
                current.address === ""
                    ? (user?.address ?? "")
                    : current.address,
        }));
        setCheckoutOpen(true);
    }

    function handleCheckoutFieldChange(
        field: keyof CheckoutFields,
        value: string,
    ) {
        setCheckoutFields((current) => ({ ...current, [field]: value }));
    }

    if (listingQuery.isLoading) {
        return (
            <main
                aria-busy="true"
                className="mx-auto w-full max-w-7xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-5 lg:px-8 lg:pb-16"
            >
                <span className="sr-only">Loading listing details</span>
                <div className="mb-3 flex items-center gap-2 sm:mb-4">
                    <Skeleton className="h-4 w-14" />
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(19rem,0.55fr)] lg:gap-x-8 lg:gap-y-6">
                    <div className="min-w-0 rounded-2xl border border-border bg-card p-2 shadow-xs sm:p-3 lg:col-start-1 lg:row-start-1">
                        <Skeleton className="aspect-4/3 w-full rounded-xl sm:aspect-16/11" />
                        <div className="mt-3 flex gap-2.5">
                            {Array.from({ length: 4 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="size-16 shrink-0 rounded-xl sm:size-20"
                                />
                            ))}
                        </div>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start">
                        <div className="flex gap-2">
                            <Skeleton className="h-6 w-20 rounded-full" />
                            <Skeleton className="h-6 w-16 rounded-full" />
                        </div>
                        <Skeleton className="mt-4 h-8 w-5/6" />
                        <Skeleton className="mt-2 h-8 w-3/5" />
                        <Skeleton className="mt-4 h-4 w-2/3" />
                        <Skeleton className="mt-5 h-10 w-1/2" />
                        <Skeleton className="mt-5 h-12 w-full rounded-xl" />
                        <Skeleton className="mx-auto mt-3 h-3.5 w-3/5" />
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            <Skeleton className="h-11 rounded-xl" />
                            <Skeleton className="h-11 rounded-xl" />
                        </div>
                        <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                            <Skeleton className="size-11 shrink-0 rounded-xl" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-2/3" />
                                <Skeleton className="h-3 w-1/2" />
                            </div>
                            <Skeleton className="h-11 w-16 rounded-xl" />
                        </div>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:col-start-1 lg:row-start-2">
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="mt-4 h-4 w-full" />
                        <Skeleton className="mt-2 h-4 w-11/12" />
                        <Skeleton className="mt-2 h-4 w-4/5" />
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:col-start-1 lg:row-start-3">
                        <Skeleton className="h-6 w-36" />
                        <div className="mt-5 space-y-5">
                            {Array.from({ length: 2 }).map((_, index) => (
                                <div key={index} className="flex gap-3">
                                    <Skeleton className="size-9 shrink-0 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-3.5 w-1/3" />
                                        <Skeleton className="h-3.5 w-full" />
                                        <Skeleton className="h-3.5 w-4/5" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    if (listingQuery.isError || !listing) {
        return (
            <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:py-20">
                <span
                    aria-hidden="true"
                    className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground"
                >
                    <PackageX className="size-6" />
                </span>
                <h1 className="mt-5 font-display text-2xl font-bold sm:text-3xl">
                    Listing unavailable
                </h1>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
                    This listing may have been removed, sold, or is not
                    approved yet.
                </p>
                <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                    <Button
                        nativeButton={false}
                        size="lg"
                        className="h-11 rounded-xl px-5"
                        render={<Link href="/browse" />}
                    >
                        <Store aria-hidden="true" className="size-4" />
                        Browse listings
                    </Button>
                    <Button
                        nativeButton={false}
                        size="lg"
                        variant="outline"
                        className="h-11 rounded-xl bg-background px-5"
                        render={<Link href="/" />}
                    >
                        <Home aria-hidden="true" className="size-4" />
                        Home
                    </Button>
                </div>
            </main>
        );
    }

    const sellerName =
        listing.seller?.businessName ||
        listing.seller?.name ||
        "Phirivo Seller";
    const categoryName = listing.category?.name || "Uncategorized";

    return (
        <main className="mx-auto w-full max-w-7xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-5 lg:px-8 lg:pb-16">
            <div className="mb-3 sm:mb-4">
                <nav aria-label="Breadcrumb" className="min-w-0">
                    <ol className="flex min-w-0 items-center gap-0.5 text-xs text-muted-foreground sm:gap-1 sm:text-sm">
                        <li className="shrink-0">
                            <Link
                                href="/"
                                className="inline-flex h-11 items-center rounded-lg px-1.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                Home
                            </Link>
                        </li>
                        <li aria-hidden="true" className="shrink-0">
                            <ChevronRight className="size-3.5 text-muted-foreground/60" />
                        </li>
                        <li className="shrink-0">
                            <Link
                                href="/browse"
                                className="inline-flex h-11 items-center rounded-lg px-1.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                Browse
                            </Link>
                        </li>
                        <li
                            aria-hidden="true"
                            className="hidden shrink-0 sm:block"
                        >
                            <ChevronRight className="size-3.5 text-muted-foreground/60" />
                        </li>
                        <li className="hidden min-w-0 sm:block">
                            <Link
                                href={`/browse?categoryId=${encodeURIComponent(listing.categoryId)}`}
                                className="inline-flex h-11 max-w-44 items-center truncate rounded-lg px-1.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            >
                                {categoryName}
                            </Link>
                        </li>
                        <li
                            aria-hidden="true"
                            className="hidden shrink-0 sm:block"
                        >
                            <ChevronRight className="size-3.5 text-muted-foreground/60" />
                        </li>
                        <li
                            aria-hidden="true"
                            className="shrink-0 sm:hidden"
                        >
                            <ChevronRight className="size-3.5 text-muted-foreground/60" />
                        </li>
                        <li className="min-w-0 flex-1">
                            <span
                                aria-current="page"
                                className="block truncate text-sm font-medium text-foreground sm:text-sm"
                            >
                                {listing.title}
                            </span>
                        </li>
                    </ol>
                </nav>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(19rem,0.55fr)] lg:gap-x-8 lg:gap-y-6">
                <ListingGallery
                    key={`gallery-${listing._id}`}
                    title={listing.title}
                    images={listing.images}
                    isFeatured={listing.isFeatured}
                />

                <ListingPurchaseCard
                    listing={listing}
                    shop={shopQuery.data?.shop ?? null}
                    shopLoading={shopQuery.isLoading}
                    shopError={shopQuery.isError}
                    buyAnchorRef={buyAnchorRef}
                    onBuy={openCheckout}
                />

                <section
                    aria-labelledby="listing-description-heading"
                    className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 lg:col-start-1 lg:row-start-2"
                >
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                        Details
                    </p>
                    <h2
                        id="listing-description-heading"
                        className="mt-1 font-display text-xl font-bold"
                    >
                        Description
                    </h2>
                    <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-7 text-muted-foreground">
                        {listing.description}
                    </p>
                </section>

                <ListingReviews
                    key={`reviews-${listing._id}`}
                    listingId={listing._id}
                />
            </div>

            {shopSlug && moreFromSeller.length > 0 && (
                <section
                    aria-labelledby="more-from-seller-heading"
                    className="mt-10 sm:mt-12"
                >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                Same shop
                            </p>
                            <h2
                                id="more-from-seller-heading"
                                className="mt-1 font-display text-2xl font-bold tracking-tight"
                            >
                                More from {sellerName}
                            </h2>
                        </div>
                        <Link
                            href={`/shops/${shopSlug}`}
                            className="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                        >
                            Visit shop
                            <ArrowRight
                                aria-hidden="true"
                                className="size-4"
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

            <ListingCheckoutDialog
                listing={listing}
                open={checkoutOpen}
                onOpenChange={setCheckoutOpen}
                fields={checkoutFields}
                onFieldChange={handleCheckoutFieldChange}
            />

            <ListingMobileBuyBar
                listing={listing}
                visible={showMobileBuyBar}
                onBuy={openCheckout}
            />
        </main>
    );
}
