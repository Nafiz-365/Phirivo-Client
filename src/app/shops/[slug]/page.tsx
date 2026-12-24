import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
    ChevronLeft,
    ChevronRight,
    MapPin,
    ShieldCheck,
    Star,
} from "lucide-react";
import { ListingCard } from "@/components/common/ListingCard";
import { ShopBannerVisual } from "@/components/shop/ShopBannerVisual";
import { ShopShareButton } from "@/components/shop/ShopShareButton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getInitials, formatProfileMonthYear } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { fetchShop, ShopNotFoundError } from "@/lib/shops";

type ShopPageProps = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const getShop = cache(async (slug: string, page: number) => {
    try {
        return await fetchShop(slug, { page, limit: 24 });
    } catch (error) {
        if (error instanceof ShopNotFoundError) {
            return null;
        }
        throw error;
    }
});

export async function generateMetadata({
    params,
}: ShopPageProps): Promise<Metadata> {
    const { slug } = await params;
    try {
        const data = await getShop(slug, 1);
        if (!data) {
            return { title: "Shop not found" };
        }
        const storeName =
            data.shop.businessName || data.shop.name || "Phirivo Shop";
        const description =
            data.shop.shopTagline ||
            data.shop.businessDescription ||
            `Explore listings from ${storeName} on Phirivo.`;
        const images = data.shop.shopBanner
            ? [data.shop.shopBanner]
            : data.shop.image
              ? [data.shop.image]
              : undefined;

        return {
            title: storeName,
            description,
            alternates: {
                canonical: `/shops/${data.shop.shopSlug || slug}`,
            },
            openGraph: {
                type: "website",
                title: `${storeName} | Phirivo`,
                description,
                ...(images ? { images } : {}),
            },
            twitter: {
                card: images ? "summary_large_image" : "summary",
                title: `${storeName} | Phirivo`,
                description,
                ...(images ? { images } : {}),
            },
        };
    } catch {
        return { title: "Shop" };
    }
}

export default async function ShopPage({ params, searchParams }: ShopPageProps) {
    const { slug } = await params;
    const query = await searchParams;
    const rawPage = Array.isArray(query.page) ? query.page[0] : query.page;
    const requestedPage = Math.max(
        1,
        Number.parseInt(rawPage || "1", 10) || 1,
    );
    const data = await getShop(slug, requestedPage);
    if (!data) {
        notFound();
    }

    const currentShopSlug = data.shop.shopSlug;
    if (currentShopSlug && currentShopSlug !== slug) {
        const redirectParams = new URLSearchParams();
        for (const [key, value] of Object.entries(query)) {
            if (Array.isArray(value)) {
                for (const item of value) {
                    redirectParams.append(key, item);
                }
            } else if (typeof value === "string") {
                redirectParams.set(key, value);
            }
        }
        const queryString = redirectParams.toString();
        permanentRedirect(
            `/shops/${encodeURIComponent(currentShopSlug)}${
                queryString ? `?${queryString}` : ""
            }`,
        );
    }

    const { shop, listings, total, totalPages } = data;
    const page = Math.min(data.page, totalPages);
    const storeName =
        shop.businessName || shop.name || "Phirivo Shop";
    const basePath = `/shops/${shop.shopSlug || slug}`;
    const rating = shop.rating || { average: null, count: 0 };
    const memberSince = shop.createdAt
        ? formatProfileMonthYear(shop.createdAt)
        : null;

    return (
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                <div className="relative">
                    <ShopBannerVisual
                        banner={shop.shopBanner}
                        storeName={storeName}
                        className="h-36 sm:h-52 lg:h-60"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-linear-to-t from-foreground/20 via-transparent to-transparent"
                    />
                    <div className="absolute right-4 top-4 z-10">
                        <ShopShareButton storeName={storeName} />
                    </div>
                </div>

                <div className="px-4 pb-5 sm:px-6">
                    <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
                        <Avatar className="size-20 shrink-0 rounded-2xl shadow-sm ring-4 ring-card">
                            {shop.image && (
                                <AvatarImage src={shop.image} alt="" />
                            )}
                            <AvatarFallback className="rounded-2xl text-lg font-semibold">
                                {getInitials(storeName, "S")}
                            </AvatarFallback>
                        </Avatar>

                        <div className="min-w-0 flex-1 sm:pb-1">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                <Badge
                                    variant="outline"
                                    className="h-6 gap-1.5 border-primary/25 bg-primary/10 px-2 text-primary normal-case tracking-normal"
                                >
                                    <ShieldCheck aria-hidden="true" />
                                    Verified seller
                                </Badge>
                                {shop.shopLocation && (
                                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin
                                            aria-hidden="true"
                                            className="size-3.5"
                                        />
                                        {shop.shopLocation}
                                    </span>
                                )}
                                {rating.count > 0 &&
                                    rating.average !== null && (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                                            <Star
                                                aria-hidden="true"
                                                className="size-3.5 fill-accent text-accent"
                                            />
                                            {rating.average.toFixed(1)}
                                            <span className="font-normal text-muted-foreground">
                                                ({rating.count}{" "}
                                                {rating.count === 1
                                                    ? "review"
                                                    : "reviews"}
                                                )
                                            </span>
                                        </span>
                                    )}
                            </div>
                            <h1 className="mt-2 wrap-break-word font-display text-2xl font-bold sm:text-3xl">
                                {storeName}
                            </h1>
                            {shop.shopTagline && (
                                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                                    {shop.shopTagline}
                                </p>
                            )}
                        </div>
                    </div>

                    {shop.businessDescription && (
                        <p className="mt-4 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                            {shop.businessDescription}
                        </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {memberSince && <span>Seller since {memberSince}</span>}
                        <span>
                            {total} active{" "}
                            {total === 1 ? "listing" : "listings"}
                        </span>
                    </div>
                </div>
            </section>

            <section>
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                            Shop listings
                        </p>
                        <h2 className="mt-0.5 font-display text-xl font-bold sm:text-2xl">
                            Listings from {storeName}
                        </h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {total} {total === 1 ? "item" : "items"}
                    </p>
                </div>

                {listings.length > 0 ? (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                        {listings.map((listing) => (
                            <ListingCard key={listing._id} listing={listing} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-4 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
                        <p className="font-display text-lg font-semibold">
                            No active listings yet
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Check back soon for new items from {storeName}.
                        </p>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            size="sm"
                            className="mt-4 h-9 rounded-xl"
                            render={<Link href="/browse" />}
                        >
                            Browse other listings
                        </Button>
                    </div>
                )}
            </section>

            {totalPages > 1 && (
                <nav
                    aria-label="Shop listings pagination"
                    className="flex items-center justify-between gap-3 border-t border-border/70 pt-5"
                >
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className={cn(
                            "h-9 rounded-xl",
                            page <= 1 && "pointer-events-none opacity-50",
                        )}
                        render={
                            <Link
                                href={
                                    page <= 1
                                        ? basePath
                                        : `${basePath}?page=${page - 1}`
                                }
                                aria-disabled={page <= 1}
                            />
                        }
                    >
                        <ChevronLeft aria-hidden="true" />
                        Previous
                    </Button>
                    <p className="text-xs text-muted-foreground">
                        Page {page} of {totalPages}
                    </p>
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className={cn(
                            "h-9 rounded-xl",
                            page >= totalPages &&
                                "pointer-events-none opacity-50",
                        )}
                        render={
                            <Link
                                href={
                                    page >= totalPages
                                        ? `${basePath}?page=${totalPages}`
                                        : `${basePath}?page=${page + 1}`
                                }
                                aria-disabled={page >= totalPages}
                            />
                        }
                    >
                        Next
                        <ChevronRight aria-hidden="true" />
                    </Button>
                </nav>
            )}
        </main>
    );
}
