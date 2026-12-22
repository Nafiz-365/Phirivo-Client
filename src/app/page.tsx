"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    BookOpen,
    Camera,
    CreditCard,
    MapPin,
    MessageSquareText,
    Search,
    ShieldCheck,
    Shirt,
    ShoppingBag,
    Smartphone,
    Star,
    Store,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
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
import { HeroSlideshow } from "@/components/common/HeroSlideshow";
import { MarketplaceMarquee } from "@/components/common/MarketplaceMarquee";
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";
import { fetchFeaturedListings } from "@/lib/listings";
import { fetchCategories } from "@/lib/server-api";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

const heroContainerVariants = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.08,
        },
    },
};

const heroItemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: EASE_OUT_EXPO },
    },
};

const quickSearches = ["iPhone", "Camera", "Furniture", "Books", "Vinyl"];

const popularCities = [
    "Dhaka",
    "Chattogram",
    "Sylhet",
    "Rajshahi",
    "Khulna",
    "Gazipur",
];

const quickExploreTiles = [
    {
        icon: Smartphone,
        label: "Phones & Tech",
        sub: "Tested gadgets",
        href: "/browse?q=iPhone",
    },
    {
        icon: Shirt,
        label: "Fashion",
        sub: "Pre-loved styles",
        href: "/browse?q=Fashion",
    },
    {
        icon: Camera,
        label: "Cameras & Gear",
        sub: "Ready to shoot",
        href: "/browse?q=Camera",
    },
    {
        icon: BookOpen,
        label: "Books & Vintage",
        sub: "Stories & keepsakes",
        href: "/browse?q=Books",
    },
];

const processSteps = [
    {
        number: "01",
        title: "Create your account",
        description: "Sign up in seconds to buy or apply as a verified seller.",
    },
    {
        number: "02",
        title: "List or browse",
        description: "Discover moderated finds or list items you no longer use.",
    },
    {
        number: "03",
        title: "Pay safely in BDT",
        description: "Every checkout is protected through Stripe card payments.",
    },
    {
        number: "04",
        title: "Receive & review",
        description: "Confirm delivery and share an honest review with the community.",
    },
];

const trustPillars = [
    {
        icon: BadgeCheck,
        title: "Verified sellers",
        description: "Every seller passes identity review before posting items.",
    },
    {
        icon: ShieldCheck,
        title: "Moderated listings",
        description: "Admins review listings before they go live in browse.",
    },
    {
        icon: CreditCard,
        title: "Protected checkout",
        description: "Secure BDT card payments powered by Stripe Checkout.",
    },
    {
        icon: MessageSquareText,
        title: "Real buyer reviews",
        description: "Only buyers with delivered orders can rate a purchase.",
    },
];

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

    const heroHighlight = featuredQuery.data?.listings?.[0];

    return (
        <MotionConfig reducedMotion="user">
            <main className="overflow-x-clip">
                {/* First-look hero with choreographed staggered entrance */}
                <HeroSlideshow>
                    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-12">
                        <motion.div
                            variants={heroContainerVariants}
                            initial="hidden"
                            animate="visible"
                            className="max-w-2xl"
                        >
                            <motion.p
                                variants={heroItemVariants}
                                className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3.5 py-1 text-xs font-medium text-primary-foreground backdrop-blur-sm sm:text-sm"
                            >
                                <span
                                    aria-hidden="true"
                                    className="size-1.5 rounded-full bg-accent"
                                />
                                Trusted pre-owned marketplace in Bangladesh
                            </motion.p>

                            <motion.h1
                                variants={heroItemVariants}
                                className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-tight text-primary-foreground sm:text-5xl lg:text-[3.5rem]"
                            >
                                Buy &amp; sell good things
                                <span className="block text-accent">
                                    with people you trust.
                                </span>
                            </motion.h1>

                            <motion.p
                                variants={heroItemVariants}
                                className="mt-4 max-w-lg text-sm leading-6 text-primary-foreground/85 sm:text-base sm:leading-7"
                            >
                                Find verified phones, cameras, fashion, books,
                                and vintage gems — or pass along what you no
                                longer need safely in BDT.
                            </motion.p>

                            <motion.form
                                variants={heroItemVariants}
                                onSubmit={submitSearch}
                                role="search"
                                className="mt-6 flex flex-col gap-2 rounded-2xl border border-primary-foreground/15 bg-background/95 p-2 text-foreground shadow-xl backdrop-blur-md sm:flex-row"
                            >
                                <div className="relative flex-1">
                                    <Search
                                        aria-hidden="true"
                                        className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                    />
                                    <Input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="What are you looking for today?"
                                        aria-label="Search listings"
                                        className="h-11 border-0 bg-transparent pl-10 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:text-base"
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    size="lg"
                                    className="h-11 shrink-0 rounded-xl px-6 font-semibold"
                                >
                                    Search
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </Button>
                            </motion.form>

                            <motion.div
                                variants={heroItemVariants}
                                className="mt-3.5 flex flex-wrap items-center gap-2"
                            >
                                <span className="text-xs font-medium text-primary-foreground/75">
                                    Trending:
                                </span>
                                {quickSearches.map((item) => (
                                    <Link
                                        key={item}
                                        href={`/browse?q=${encodeURIComponent(item)}`}
                                        className="rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1 text-xs font-medium text-primary-foreground backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
                                    >
                                        {item}
                                    </Link>
                                ))}
                            </motion.div>

                            <motion.div
                                variants={heroItemVariants}
                                className="mt-6 flex flex-col gap-3 sm:flex-row"
                            >
                                <Button
                                    nativeButton={false}
                                    size="lg"
                                    variant="accent"
                                    className="h-12 rounded-xl px-6 font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
                                    render={<Link href="/browse" />}
                                >
                                    <Search aria-hidden="true" />
                                    Browse listings
                                </Button>
                                <Button
                                    nativeButton={false}
                                    size="lg"
                                    variant="outline"
                                    className="h-12 rounded-xl border-primary-foreground/30 bg-primary-foreground/10 px-6 text-primary-foreground backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-primary-foreground/20 hover:text-primary-foreground active:translate-y-0"
                                    render={<Link href="/register" />}
                                >
                                    <Store aria-hidden="true" />
                                    Start selling
                                </Button>
                            </motion.div>
                        </motion.div>

                        {/* Right-side interactive quick-connect card with float settle */}
                        <motion.div
                            initial={{ opacity: 0, y: 26, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                                duration: 0.65,
                                delay: 0.2,
                                ease: EASE_OUT_EXPO,
                            }}
                            whileHover={{ y: -4 }}
                            className="hidden rounded-3xl border border-primary-foreground/15 bg-background/95 p-5 text-foreground shadow-2xl backdrop-blur-md lg:block"
                        >
                            {heroHighlight ? (
                                <Link
                                    href={`/listings/${heroHighlight._id}`}
                                    className="group block"
                                >
                                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-primary">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span
                                                aria-hidden="true"
                                                className="size-1.5 rounded-full bg-accent"
                                            />
                                            Spotlight find
                                        </span>
                                        <ArrowUpRight
                                            aria-hidden="true"
                                            className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                    </div>
                                    <div className="mt-3 overflow-hidden rounded-2xl bg-muted">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={
                                                heroHighlight.images?.[0] ||
                                                "/file.svg"
                                            }
                                            alt={heroHighlight.title}
                                            className="aspect-4/3 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    </div>
                                    <h2 className="mt-3 line-clamp-1 font-display text-lg font-semibold group-hover:text-primary">
                                        {heroHighlight.title}
                                    </h2>
                                    <div className="mt-1.5 flex items-center justify-between gap-2">
                                        <p className="font-display text-lg font-bold text-primary tabular-nums">
                                            {heroHighlight.price.toLocaleString(
                                                "en-BD",
                                            )}{" "}
                                            BDT
                                        </p>
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <MapPin
                                                aria-hidden="true"
                                                className="size-3"
                                            />
                                            {heroHighlight.location}
                                        </span>
                                    </div>
                                </Link>
                            ) : (
                                <div>
                                    <p className="text-xs font-semibold text-primary">
                                        Jump straight in
                                    </p>
                                    <h2 className="mt-1 font-display text-lg font-semibold">
                                        Explore popular finds
                                    </h2>
                                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                                        {quickExploreTiles.map(
                                            ({
                                                icon: Icon,
                                                label,
                                                sub,
                                                href,
                                            }) => (
                                                <Link
                                                    key={label}
                                                    href={href}
                                                    className="group rounded-2xl border border-border bg-card p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-muted/50 hover:shadow-sm"
                                                >
                                                    <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                                        <Icon
                                                            aria-hidden="true"
                                                            className="size-4"
                                                        />
                                                    </span>
                                                    <p className="mt-2.5 text-sm font-semibold">
                                                        {label}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {sub}
                                                    </p>
                                                </Link>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </div>
                </HeroSlideshow>

                {/* Continuous marquee band */}
                <MarketplaceMarquee />

                {/* Shop by city strip */}
                <Reveal y={10}>
                    <section
                        aria-label="Shop by city"
                        className="border-b border-border bg-background"
                    >
                        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
                            <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-muted-foreground sm:text-sm">
                                <MapPin
                                    aria-hidden="true"
                                    className="size-4 text-primary"
                                />
                                Near you:
                            </span>
                            <div className="hide-scrollbar flex items-center gap-2 overflow-x-auto">
                                {popularCities.map((city) => (
                                    <Link
                                        key={city}
                                        href={`/browse?location=${encodeURIComponent(city)}`}
                                        className="shrink-0 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:text-primary sm:text-sm"
                                    >
                                        {city}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </section>
                </Reveal>

                {/* Featured listings */}
                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                    <Reveal className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-sm font-semibold text-primary">
                                Hand-picked for you
                            </p>
                            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                Featured listings
                            </h2>
                        </div>
                        <Link
                            href="/browse"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:underline"
                        >
                            View all
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Link>
                    </Reveal>

                    {featuredQuery.isLoading ? (
                        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, index) => (
                                <ListingCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : featuredQuery.isError ? (
                        <Reveal>
                            <div
                                role="alert"
                                className="mt-7 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-sm text-destructive"
                            >
                                Featured listings could not be loaded right now.
                            </div>
                        </Reveal>
                    ) : featuredQuery.data?.listings.length ? (
                        <StaggerContainer className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                            {featuredQuery.data.listings
                                .slice(0, 4)
                                .map((listing) => (
                                    <StaggerItem
                                        key={listing._id}
                                        whileHover={{ y: -4 }}
                                        transition={{
                                            type: "spring",
                                            stiffness: 350,
                                            damping: 25,
                                        }}
                                    >
                                        <ListingCard listing={listing} />
                                    </StaggerItem>
                                ))}
                        </StaggerContainer>
                    ) : (
                        <Reveal>
                            <div className="mt-7 flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-card p-6 text-center sm:flex-row sm:p-8 sm:text-left">
                                <div>
                                    <h3 className="font-display text-lg font-semibold">
                                        Fresh listings are on the way
                                    </h3>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Be one of the first sellers to list an
                                        item for the community.
                                    </p>
                                </div>
                                <Button
                                    nativeButton={false}
                                    render={<Link href="/register" />}
                                    className="w-full shrink-0 rounded-xl sm:w-auto"
                                >
                                    <Store aria-hidden="true" />
                                    List an item
                                </Button>
                            </div>
                        </Reveal>
                    )}
                </section>

                {/* Buyer vs Seller dual-path cards (opposed slide-in) */}
                <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
                    <div className="grid gap-5 md:grid-cols-2">
                        <Reveal x={-24} y={0}>
                            <div className="flex h-full flex-col justify-between rounded-3xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-8">
                                <div>
                                    <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                                        <ShoppingBag
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-5 font-display text-2xl font-bold">
                                        Looking for a great deal?
                                    </h2>
                                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
                                        Browse moderated items, save favorites
                                        to your wishlist, and pay safely in BDT
                                        with Stripe.
                                    </p>
                                </div>
                                <div className="mt-6">
                                    <Button
                                        nativeButton={false}
                                        size="lg"
                                        className="h-11 w-full rounded-xl sm:w-auto"
                                        render={<Link href="/browse" />}
                                    >
                                        Start browsing
                                        <ArrowRight aria-hidden="true" />
                                    </Button>
                                </div>
                            </div>
                        </Reveal>

                        <Reveal x={24} y={0} delay={0.08}>
                            <div className="flex h-full flex-col justify-between rounded-3xl border border-primary/20 bg-primary p-6 text-primary-foreground transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8">
                                <div>
                                    <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground">
                                        <Store
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-5 font-display text-2xl font-bold">
                                        Have something to pass on?
                                    </h2>
                                    <p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/80 sm:text-base">
                                        Verify your seller account once, upload
                                        photos in minutes, and reach buyers
                                        across Bangladesh.
                                    </p>
                                </div>
                                <div className="mt-6">
                                    <Button
                                        nativeButton={false}
                                        size="lg"
                                        variant="accent"
                                        className="h-11 w-full rounded-xl font-semibold sm:w-auto"
                                        render={<Link href="/register" />}
                                    >
                                        Become a seller
                                        <ArrowRight aria-hidden="true" />
                                    </Button>
                                </div>
                            </div>
                        </Reveal>
                    </div>
                </section>

                {/* Browse by category */}
                <section className="border-y border-border bg-muted/35">
                    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <Reveal className="flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <p className="text-sm font-semibold text-primary">
                                    Explore everything
                                </p>
                                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                    Browse by category
                                </h2>
                            </div>
                            <Link
                                href="/categories"
                                className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:underline"
                            >
                                All categories
                                <ArrowUpRight
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </Link>
                        </Reveal>
                        {categoriesQuery.isLoading ? (
                            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <Skeleton
                                        key={index}
                                        className="h-24 w-full rounded-2xl"
                                    />
                                ))}
                            </div>
                        ) : categoriesQuery.isError ? (
                            <p
                                role="alert"
                                className="mt-7 text-sm text-destructive"
                            >
                                Categories could not be loaded.
                            </p>
                        ) : categoriesQuery.data?.length ? (
                            <StaggerContainer className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                                {categoriesQuery.data
                                    .slice(0, 6)
                                    .map((category) => (
                                        <StaggerItem
                                            key={category._id}
                                            whileHover={{ y: -3 }}
                                            transition={{
                                                type: "spring",
                                                stiffness: 350,
                                                damping: 25,
                                            }}
                                        >
                                            <Link
                                                href={`/browse?categoryId=${category._id}`}
                                                className="group flex min-h-24 items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/35 hover:shadow-md"
                                            >
                                                <div className="min-w-0">
                                                    <h3 className="font-display text-base font-semibold transition-colors group-hover:text-primary sm:text-lg">
                                                        {category.name}
                                                    </h3>
                                                    {category.description && (
                                                        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground sm:text-sm">
                                                            {
                                                                category.description
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                                    <ArrowRight
                                                        aria-hidden="true"
                                                        className="size-4 transition-transform group-hover:translate-x-0.5"
                                                    />
                                                </span>
                                            </Link>
                                        </StaggerItem>
                                    ))}
                            </StaggerContainer>
                        ) : (
                            <p className="mt-7 text-sm text-muted-foreground">
                                Categories will appear here when available.
                            </p>
                        )}
                    </div>
                </section>

                {/* Trust pillars */}
                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                    <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {trustPillars.map(
                            ({ icon: Icon, title, description }) => (
                                <StaggerItem
                                    key={title}
                                    whileHover={{ y: -3 }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 350,
                                        damping: 25,
                                    }}
                                    className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/25 hover:shadow-sm"
                                >
                                    <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <Icon
                                            aria-hidden="true"
                                            className="size-5"
                                            strokeWidth={1.75}
                                        />
                                    </span>
                                    <h3 className="mt-4 font-display text-base font-semibold">
                                        {title}
                                    </h3>
                                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                        {description}
                                    </p>
                                </StaggerItem>
                            ),
                        )}
                    </StaggerContainer>
                </section>

                {/* How Phirivo works */}
                <section className="border-t border-border bg-muted/30">
                    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <Reveal className="max-w-xl">
                            <p className="text-sm font-semibold text-primary">
                                Simple &amp; transparent
                            </p>
                            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                How Phirivo works
                            </h2>
                        </Reveal>
                        <StaggerContainer
                            staggerDelay={0.1}
                            className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                        >
                            {processSteps.map((step) => (
                                <StaggerItem key={step.number}>
                                    <Card className="h-full rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-sm">
                                        <CardHeader>
                                            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-semibold text-primary">
                                                {step.number}
                                            </span>
                                            <CardTitle className="mt-3 font-display text-base">
                                                {step.title}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <CardDescription className="leading-6">
                                                {step.description}
                                            </CardDescription>
                                        </CardContent>
                                    </Card>
                                </StaggerItem>
                            ))}
                        </StaggerContainer>
                    </div>
                </section>

                {/* Community reviews */}
                {testimonialsQuery.data?.reviews.length ? (
                    <section className="border-t border-border bg-background">
                        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                            <Reveal className="max-w-xl">
                                <p className="text-sm font-semibold text-primary">
                                    Real feedback
                                </p>
                                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                    Loved by the community
                                </h2>
                            </Reveal>
                            <StaggerContainer className="mt-7 grid gap-5 md:grid-cols-3">
                                {testimonialsQuery.data.reviews.map(
                                    (review) => (
                                        <StaggerItem
                                            key={review._id}
                                            whileHover={{ y: -3 }}
                                            transition={{
                                                type: "spring",
                                                stiffness: 350,
                                                damping: 25,
                                            }}
                                        >
                                            <Card className="h-full rounded-2xl">
                                                <CardContent className="flex h-full flex-col p-6">
                                                    <div
                                                        className="flex items-center gap-0.5 text-accent"
                                                        aria-label={`${review.rating} out of 5 stars`}
                                                    >
                                                        {Array.from({
                                                            length: 5,
                                                        }).map((_, index) => (
                                                            <Star
                                                                key={index}
                                                                aria-hidden="true"
                                                                className={`size-4 ${
                                                                    index <
                                                                    review.rating
                                                                        ? "fill-accent text-accent"
                                                                        : "text-border"
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                    <p className="mt-4 flex-1 text-sm leading-6 text-foreground">
                                                        &ldquo;{review.comment}
                                                        &rdquo;
                                                    </p>
                                                    <p className="mt-5 border-t border-border pt-4 text-xs font-semibold text-muted-foreground">
                                                        {review.reviewerName ||
                                                            "Phirivo buyer"}
                                                    </p>
                                                </CardContent>
                                            </Card>
                                        </StaggerItem>
                                    ),
                                )}
                            </StaggerContainer>
                        </div>
                    </section>
                ) : null}
            </main>
        </MotionConfig>
    );
}
