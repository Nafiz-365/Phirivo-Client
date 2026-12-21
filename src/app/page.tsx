"use client";

import Image from "next/image";
import Link from "next/link";
import {
    BadgeCheck,
    Bot,
    CreditCard,
    MessageSquareText,
    Search,
    ShieldCheck,
    Store,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/common/ListingCard";
import { ListingCardSkeleton } from "@/components/common/ListingCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchFeaturedListings } from "@/lib/listings";
import { fetchCategories } from "@/lib/server-api";

const processSteps = [
    {
        number: "1",
        title: "Create your account",
        description: "Join as a buyer or seller.",
    },
    {
        number: "2",
        title: "List or browse",
        description: "Find something or sell what you do not need.",
    },
    {
        number: "3",
        title: "Pay securely",
        description: "Complete checkout through Stripe.",
    },
    {
        number: "4",
        title: "Review and repeat",
        description: "Receive the item and leave a review.",
    },
];

const marketplaceBenefits = [
    { icon: BadgeCheck, label: "Verified sellers" },
    { icon: ShieldCheck, label: "Moderated listings" },
    { icon: CreditCard, label: "Secure payments" },
    { icon: MessageSquareText, label: "Community reviews" },
    { icon: Bot, label: "AI shopping assistant", href: "/assistant" },
];

export default function Home() {
    const featuredQuery = useQuery({
        queryKey: ["listings", "featured"],
        queryFn: () => fetchFeaturedListings(8),
    });
    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });
    const testimonialsQuery = useQuery({
        queryKey: ["reviews", "featured"],
        queryFn: async () => {
            const apiBase =
                process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
            const response = await fetch(`${apiBase}/reviews/featured?limit=3`, {
                cache: "no-store",
            });
            if (!response.ok) throw new Error("Failed to fetch testimonials");
            return (await response.json()) as {
                reviews: Array<{
                    _id: string;
                    rating: number;
                    comment: string;
                    reviewerName?: string;
                }>;
            };
        },
    });

    return (
        <main>
            <section className="border-b border-border bg-background">
                <div className="mx-auto grid max-w-360 items-center gap-10 px-4 py-12 sm:px-6 lg:min-h-136 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-6">
                    <div className="max-w-xl">
                        <p className="text-sm font-medium text-muted-foreground">
                            Community marketplace
                        </p>
                        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.06] text-foreground sm:text-5xl sm:tracking-tight lg:text-[3.25rem]">
                            Give good things
                            <span className="block text-primary">
                                another life
                            </span>
                        </h1>
                        <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                            Browse pre-owned goods from verified sellers, or
                            list something you no longer need.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Button
                                nativeButton={false}
                                size="lg"
                                className="h-12"
                                render={<Link href="/browse" />}
                            >
                                <Search aria-hidden="true" className="size-4" />
                                Browse listings
                            </Button>
                            <Button
                                nativeButton={false}
                                size="lg"
                                variant="accent"
                                className="h-12"
                                render={<Link href="/register" />}
                            >
                                <Store aria-hidden="true" className="size-4" />
                                Start selling
                            </Button>
                        </div>
                    </div>

                    <div className="relative min-h-96 overflow-hidden rounded-2xl bg-muted sm:min-h-120 lg:min-h-128">
                        <Image
                            src="/images/phirivo-clothing-racks.jpg"
                            alt="Clothing displayed on wooden racks inside a clothing shop"
                            fill
                            preload
                            sizes="(min-width: 1280px) 650px, (min-width: 1024px) 55vw, 100vw"
                            className="object-cover"
                        />
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                <div className="flex items-end justify-between gap-4">
                    <h2 className="font-display text-2xl font-bold sm:text-3xl">
                        Featured listings
                    </h2>
                    <Link
                        href="/browse"
                        className="text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline"
                    >
                        View all
                    </Link>
                </div>

                {featuredQuery.isLoading ? (
                    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <ListingCardSkeleton key={index} />
                        ))}
                    </div>
                ) : featuredQuery.isError ? (
                    <div
                        role="alert"
                        className="mt-8 rounded-xl border border-destructive/20 p-6 text-sm text-destructive"
                    >
                        Featured listings could not be loaded.
                    </div>
                ) : featuredQuery.data?.listings.length ? (
                    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {featuredQuery.data.listings
                            .slice(0, 4)
                            .map((listing) => (
                                <ListingCard
                                    key={listing._id}
                                    listing={listing}
                                />
                            ))}
                    </div>
                ) : (
                    <div className="mt-8 rounded-xl border border-border bg-card p-6">
                        <h3 className="font-display text-lg font-semibold">
                            No featured listings yet
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Approved listings will appear here.
                        </p>
                    </div>
                )}
            </section>

            <section className="border-y border-border bg-background">
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                    <h2 className="font-display text-2xl font-bold sm:text-3xl">
                        How Phirivo works
                    </h2>
                    <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                        {processSteps.map((step) => (
                            <li
                                key={step.number}
                                className="border-t border-border pt-5"
                            >
                                <span className="font-mono text-sm tabular-nums text-muted-foreground">
                                    {step.number}
                                </span>
                                <h3 className="mt-4 font-display text-base font-semibold">
                                    {step.title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                    {step.description}
                                </p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                    Browse by category
                </h2>
                {categoriesQuery.isLoading ? (
                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-24 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : categoriesQuery.isError ? (
                    <p role="alert" className="mt-8 text-sm text-destructive">
                        Categories could not be loaded.
                    </p>
                ) : categoriesQuery.data?.length ? (
                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        {categoriesQuery.data.slice(0, 6).map((category) => (
                            <Link
                                key={category._id}
                                href={`/browse?categoryId=${category._id}`}
                                className="group flex min-h-24 items-end rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30 hover:bg-muted/40"
                            >
                                <h3 className="font-display font-semibold transition-colors group-hover:text-primary">
                                    {category.name}
                                </h3>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <p className="mt-8 text-sm text-muted-foreground">
                        Categories will appear here when available.
                    </p>
                )}
            </section>

            <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
                <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-5">
                    {marketplaceBenefits.map(({ icon: Icon, label, href }) => (
                        <li
                            key={label}
                            className="flex items-center gap-3 border-t border-border py-4"
                        >
                            <Icon
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            {href ? (
                                <Link
                                    href={href}
                                    className="text-sm font-medium transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    {label}
                                </Link>
                            ) : (
                                <span className="text-sm font-medium">
                                    {label}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            </section>

            {testimonialsQuery.data?.reviews.length ? (
                <section className="border-t border-border bg-muted/40">
                    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                        <h2 className="font-display text-2xl font-bold sm:text-3xl">
                            Community reviews
                        </h2>
                        <div className="mt-8 grid gap-4 md:grid-cols-3">
                            {testimonialsQuery.data.reviews.map((review) => (
                                <article
                                    key={review._id}
                                    className="rounded-xl border border-border bg-card p-5"
                                >
                                    <p className="text-sm font-semibold text-primary">
                                        {review.rating}/5
                                    </p>
                                    <p className="mt-3 text-sm leading-6">
                                        &ldquo;{review.comment}&rdquo;
                                    </p>
                                    <p className="mt-4 text-xs font-medium text-muted-foreground">
                                        {review.reviewerName || "Phirivo buyer"}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            ) : null}
        </main>
    );
}
