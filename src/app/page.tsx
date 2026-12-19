"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import {
    BadgeCheck,
    Bot,
    CreditCard,
    MessageSquareText,
    PackageCheck,
    Search,
    ShieldCheck,
    Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/common/ListingCard";
import { ListingCardSkeleton } from "@/components/common/ListingCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchFeaturedListings } from "@/lib/listings";
import { fetchCategories } from "@/lib/server-api";

export default function Home() {
    const featuredQuery = useQuery({
        queryKey: ["listings", "featured"],
        queryFn: () => fetchFeaturedListings(8),
    });
    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    return (
        <main>
            <section className="relative overflow-hidden border-b border-border bg-[#F4F7F2]">
                <div className="absolute right-[-8rem] top-[-10rem] size-[24rem] rounded-full bg-brand-glow/10 blur-3xl" />
                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55 }}
                    >
                        <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-glow">
                            Community marketplace
                        </p>
                        <h1 className="mt-5 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                            Give good things
                            <span className="text-brand"> another life.</span>
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                            Buy and sell pre-owned goods from verified sellers
                            in a safer, simpler community marketplace.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Button
                                nativeButton={false}
                                size="lg"
                                className="bg-brand text-brand-foreground hover:bg-brand/90"
                                render={<Link href="/register" />}
                            >
                                <Store />
                                Start Selling
                            </Button>
                            <Button
                                nativeButton={false}
                                size="lg"
                                variant="outline"
                                render={<Link href="/browse" />}
                            >
                                <Search />
                                Explore Listings
                            </Button>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.55, delay: 0.12 }}
                        className="relative mx-auto h-[20rem] w-full max-w-lg rounded-[2rem] border border-brand/10 bg-brand p-5 shadow-2xl sm:h-[26rem]"
                    >
                        <div className="absolute -left-4 top-10 rounded-xl border border-border bg-white p-3 shadow-lg">
                            <BadgeCheck className="size-5 text-brand" />
                            <p className="mt-1 text-xs font-bold">Verified sellers</p>
                        </div>
                        <div className="absolute -right-3 bottom-12 rounded-xl border border-border bg-white p-3 shadow-lg">
                            <CreditCard className="size-5 text-brand-glow" />
                            <p className="mt-1 text-xs font-bold">Secure checkout</p>
                        </div>
                        <div className="flex h-full items-end justify-center overflow-hidden rounded-[1.35rem] bg-[#D8E6DC]">
                            <div className="mb-[-2rem] grid w-[78%] grid-cols-2 gap-3 rotate-[-3deg]">
                                {["Phone", "Chair", "Camera", "Watch"].map((label) => (
                                    <div
                                        key={label}
                                        className="aspect-[4/3] rounded-xl border border-brand/10 bg-white p-3 shadow-md"
                                    >
                                        <div className="size-full rounded-lg bg-[#EEF1EC] flex items-end p-2">
                                            <span className="text-xs font-bold text-brand">
                                                {label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-glow">
                            Fresh finds
                        </p>
                        <h2 className="mt-2 font-display text-3xl font-bold">
                            Featured Listings
                        </h2>
                    </div>
                    <Link
                        href="/browse"
                        className="hidden text-sm font-bold text-brand hover:underline sm:block"
                    >
                        View all
                    </Link>
                </div>

                {featuredQuery.isLoading ? (
                    <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <ListingCardSkeleton key={index} />
                        ))}
                    </div>
                ) : featuredQuery.isError ? (
                    <div className="mt-7 rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                        Featured listings could not be loaded.
                    </div>
                ) : featuredQuery.data?.listings.length ? (
                    <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {featuredQuery.data.listings.slice(0, 4).map((listing) => (
                            <ListingCard key={listing._id} listing={listing} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-7 rounded-xl border border-dashed border-border p-10 text-center">
                        <h3 className="font-display text-xl font-bold">No featured listings yet</h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Approved listings will appear here.
                        </p>
                    </div>
                )}
            </section>

            <section className="border-y border-border bg-muted/40">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                    <h2 className="font-display text-3xl font-bold">How Phirivo works</h2>
                    <div className="mt-8 grid gap-5 md:grid-cols-4">
                        {[
                            ["1", "Create your account", "Join as a buyer or seller."],
                            ["2", "List or browse", "Find something or sell what you do not need."],
                            ["3", "Pay securely", "Complete checkout through Stripe."],
                            ["4", "Review and repeat", "Receive the item and leave a review."],
                        ].map(([number, title, text]) => (
                            <div key={number} className="rounded-xl border border-border bg-card p-5">
                                <span className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                                    {number}
                                </span>
                                <h3 className="mt-4 font-display font-bold">{title}</h3>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                <div>
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-glow">
                        Popular categories
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold">What are you looking for?</h2>
                </div>
                {categoriesQuery.isLoading ? (
                    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton key={index} className="h-28 w-full" />
                        ))}
                    </div>
                ) : (
                    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        {categoriesQuery.data?.slice(0, 6).map((category) => (
                            <Link
                                key={category._id}
                                href={`/browse?categoryId=${category._id}`}
                                className="group flex min-h-28 flex-col justify-end rounded-xl border border-border bg-card p-4 transition hover:-translate-y-1 hover:border-brand/30 hover:shadow-md"
                            >
                                <PackageCheck className="size-5 text-brand" />
                                <h3 className="mt-4 font-display font-bold">
                                    {category.name}
                                </h3>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                    {[
                        [ShieldCheck, "Verified Sellers"],
                        [BadgeCheck, "Moderated Listings"],
                        [CreditCard, "Secure Payments"],
                        [MessageSquareText, "Community Reviews"],
                        [Bot, "AI Shopping Assistant"],
                    ].map(([Icon, title]) => {
                        const BenefitIcon = Icon as typeof ShieldCheck;
                        return (
                            <div key={title as string} className="rounded-xl border border-border p-5">
                                <BenefitIcon className="size-5 text-brand" />
                                <p className="mt-3 font-display font-bold">{title as string}</p>
                            </div>
                        );
                    })}
                </div>
            </section>
        </main>
    );
}
