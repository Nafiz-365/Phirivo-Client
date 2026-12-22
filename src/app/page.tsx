"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
    ArrowRight,
    BadgeCheck,
    CreditCard,
    MessageSquareText,
    Search,
    ShieldCheck,
    Store,
} from "lucide-react";
import { motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
];

const quickSearches = ["iPhone", "Furniture", "Books", "Fashion"];

export default function Home() {
    const router = useRouter();
    const [search, setSearch] = useState("");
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

    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const query = search.trim();
        router.push(query ? `/browse?q=${encodeURIComponent(query)}` : "/browse");
    }

    return (
        <main>
            <section className="border-b border-border bg-muted/30">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12 lg:px-8 lg:py-16">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="max-w-xl"
                    >
                        <p className="text-sm font-medium text-primary">
                            Community marketplace
                        </p>
                        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.06] text-foreground sm:text-5xl sm:tracking-tight lg:text-[3.75rem]">
                            Good things,
                            <span className="block text-primary">
                                ready for another life
                            </span>
                        </h1>
                        <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
                            Browse verified pre-owned goods or sell something
                            you no longer need.
                        </p>

                        <form
                            onSubmit={submitSearch}
                            role="search"
                            className="mt-7 flex flex-col gap-2 rounded-xl border border-border bg-card p-2 shadow-sm sm:flex-row"
                        >
                            <div className="relative flex-1">
                                <Search
                                    aria-hidden="true"
                                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search listings"
                                    aria-label="Search listings"
                                    className="h-11 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
                                />
                            </div>
                            <Button
                                type="submit"
                                size="lg"
                                className="h-11 shrink-0"
                            >
                                Search
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </Button>
                        </form>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                                Popular
                            </span>
                            {quickSearches.map((item) => (
                                <Link
                                    key={item}
                                    href={`/browse?q=${encodeURIComponent(item)}`}
                                    className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary"
                                >
                                    {item}
                                </Link>
                            ))}
                        </div>

                        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                            <Button
                                nativeButton={false}
                                size="lg"
                                className="h-12"
                                render={<Link href="/browse" />}
                            >
                                <Search aria-hidden="true" />
                                Browse listings
                            </Button>
                            <Button
                                nativeButton={false}
                                size="lg"
                                variant="accent"
                                className="h-12"
                                render={<Link href="/register" />}
                            >
                                <Store aria-hidden="true" />
                                Start selling
                            </Button>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.35,
                            delay: 0.08,
                            ease: "easeOut",
                        }}
                        className="relative min-h-72 overflow-hidden rounded-2xl bg-muted sm:min-h-96 lg:min-h-140"
                    >
                        <Image
                            src="/images/phirivo-clothing-racks.jpg"
                            alt="Clothing displayed on wooden racks inside a clothing shop"
                            fill
                            preload
                            sizes="(min-width: 1024px) 55vw, 100vw"
                            className="object-cover"
                        />
                        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2 sm:flex-row">
                            <div className="rounded-xl border border-white/30 bg-background/95 px-4 py-3 shadow-sm backdrop-blur-sm">
                                <p className="text-xs text-muted-foreground">
                                    Marketplace
                                </p>
                                <p className="mt-1 text-sm font-semibold">
                                    Verified sellers
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/30 bg-background/95 px-4 py-3 shadow-sm backdrop-blur-sm">
                                <p className="text-xs text-muted-foreground">
                                    Listings
                                </p>
                                <p className="mt-1 text-sm font-semibold">
                                    Admin moderated
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="border-b border-border bg-background">
                <div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
                    {marketplaceBenefits
                        .slice(0, 4)
                        .map(({ icon: Icon, label }) => (
                            <div
                                key={label}
                                className="flex items-center gap-3 text-sm"
                            >
                                <Icon
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-primary"
                                    strokeWidth={1.5}
                                />
                                <span className="font-medium">{label}</span>
                            </div>
                        ))}
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-medium text-primary">
                            Fresh finds
                        </p>
                        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                            Featured listings
                        </h2>
                    </div>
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

            <section className="border-y border-border bg-muted/30">
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                    <div>
                        <p className="text-sm font-medium text-primary">
                            Simple by design
                        </p>
                        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                            How Phirivo works
                        </h2>
                    </div>
                    <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {processSteps.map((step) => (
                            <Card key={step.number} className="rounded-xl">
                                <CardHeader>
                                    <span className="font-mono text-xs text-muted-foreground">
                                        0{step.number}
                                    </span>
                                    <CardTitle className="font-display text-base">
                                        {step.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <CardDescription>
                                        {step.description}
                                    </CardDescription>
                                </CardContent>
                            </Card>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-medium text-primary">
                            Find your next thing
                        </p>
                        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                            Browse by category
                        </h2>
                    </div>
                    <Link
                        href="/categories"
                        className="text-sm font-medium text-primary"
                    >
                        All categories
                    </Link>
                </div>
                {categoriesQuery.isLoading ? (
                    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                                className="group flex min-h-28 items-end justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30 hover:bg-muted/40"
                            >
                                <h3 className="font-display font-semibold transition-colors group-hover:text-primary">
                                    {category.name}
                                </h3>
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
                                />
                            </Link>
                        ))}
                    </div>
                ) : (
                    <p className="mt-8 text-sm text-muted-foreground">
                        Categories will appear here when available.
                    </p>
                )}
            </section>

            <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
                <Card className="overflow-hidden rounded-2xl border-primary/20 bg-primary text-primary-foreground">
                    <CardContent className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
                        <div>
                            <p className="text-sm font-medium text-primary-foreground/70">
                                Sell with Phirivo
                            </p>
                            <h2 className="mt-2 max-w-xl font-display text-2xl font-bold sm:text-3xl">
                                Ready to give something another life?
                            </h2>
                            <p className="mt-3 max-w-xl text-sm leading-6 text-primary-foreground/75">
                                Create a seller account, submit a listing, and
                                let admins review it before it goes live.
                            </p>
                        </div>
                        <Button
                            nativeButton={false}
                            variant="accent"
                            size="lg"
                            render={<Link href="/register" />}
                            className="w-full sm:w-auto"
                        >
                            <Store aria-hidden="true" />
                            Start selling
                        </Button>
                    </CardContent>
                </Card>
            </section>

            {testimonialsQuery.data?.reviews.length ? (
                <section className="border-t border-border bg-muted/40">
                    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                        <h2 className="font-display text-2xl font-bold sm:text-3xl">
                            Community reviews
                        </h2>
                        <div className="mt-8 grid gap-4 md:grid-cols-3">
                            {testimonialsQuery.data.reviews.map((review) => (
                                <Card key={review._id} className="rounded-xl">
                                    <CardContent className="p-5">
                                        <p className="text-sm font-semibold text-primary">
                                            {review.rating}/5
                                        </p>
                                        <p className="mt-3 text-sm leading-6">
                                            &ldquo;{review.comment}&rdquo;
                                        </p>
                                        <p className="mt-4 text-xs font-medium text-muted-foreground">
                                            {review.reviewerName ||
                                                "Phirivo buyer"}
                                        </p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>
            ) : null}
        </main>
    );
}
