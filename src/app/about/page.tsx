"use client";

import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight,
    BadgeCheck,
    CreditCard,
    Handshake,
    HeartHandshake,
    Leaf,
    MapPin,
    MessageSquareText,
    Search,
    ShieldCheck,
    Users,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const VALUES = [
    {
        icon: BadgeCheck,
        title: "Verified sellers",
        description:
            "Every seller submits business details and identity documents for manual admin approval before listing.",
    },
    {
        icon: ShieldCheck,
        title: "Moderated listings",
        description:
            "New listings stay pending until reviewed so buyers see clearer, more trustworthy pre-owned items.",
    },
    {
        icon: CreditCard,
        title: "Secure payments",
        description:
            "Orders process safely in BDT through Stripe Checkout with clear order and delivery tracking.",
    },
    {
        icon: MessageSquareText,
        title: "Honest reviews",
        description:
            "Only buyers with a delivered order can leave one review, keeping feedback grounded and reliable.",
    },
] as const;

const PROMISES = [
    {
        icon: Leaf,
        title: "Built for reuse",
        description:
            "Keeping quality electronics, fashion, books, and home goods in circulation saves money and reduces waste.",
    },
    {
        icon: Users,
        title: "Community first",
        description:
            "Designed for everyday buyers and sellers across Bangladesh — simple to browse, fair to sell, and built around local needs.",
    },
    {
        icon: Handshake,
        title: "Fair for both sides",
        description:
            "Buyers get clear item details and a simple path to checkout. Sellers get a straightforward way to list and reach local buyers.",
    },
] as const;

export default function AboutPage() {
    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-[75vh] overflow-x-clip bg-background">
                {/* Branded hero with story image */}
                <section
                    aria-labelledby="about-hero-heading"
                    className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground"
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-28 -left-20 size-64 rounded-full bg-accent/10 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
                        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.45, ease: EASE_OUT }}
                            >
                                <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3.5 py-1 text-xs font-medium text-primary-foreground/95 sm:text-sm">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-accent"
                                    />
                                    About Phirivo
                                </p>
                                <h1
                                    id="about-hero-heading"
                                    className="mt-4 max-w-xl font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]"
                                >
                                    A second life for{" "}
                                    <span className="block text-accent">
                                        good things.
                                    </span>
                                </h1>
                                <p className="mt-5 max-w-xl text-sm leading-7 text-primary-foreground/85 sm:text-base sm:leading-8">
                                    Phirivo is a community marketplace in
                                    Bangladesh built around trust. We help
                                    everyday buyers and verified sellers pass
                                    along quality pre-owned goods with
                                    confidence.
                                </p>
                                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                                    <Button
                                        nativeButton={false}
                                        size="lg"
                                        variant="accent"
                                        className="h-11 rounded-xl px-6 font-semibold focus-visible:ring-primary-foreground/70"
                                        render={<Link href="/browse" />}
                                    >
                                        <Search aria-hidden="true" />
                                        Browse listings
                                    </Button>
                                    <Button
                                        nativeButton={false}
                                        size="lg"
                                        variant="outline"
                                        className="h-11 rounded-xl border-primary-foreground/30 bg-primary-foreground/10 px-6 text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/20 hover:text-primary-foreground focus-visible:ring-primary-foreground/70"
                                        render={<Link href="/contact" />}
                                    >
                                        Contact us
                                        <ArrowRight aria-hidden="true" />
                                    </Button>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{
                                    duration: 0.55,
                                    delay: 0.12,
                                    ease: EASE_OUT,
                                }}
                                className="relative"
                            >
                                <div className="relative overflow-hidden rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-2 shadow-2xl shadow-foreground/20">
                                    <div className="relative overflow-hidden rounded-2xl bg-muted">
                                        <Image
                                            src="/images/phirivo-clothing-racks.jpg"
                                            alt="Curated pre-owned clothing displayed on wooden racks"
                                            width={1200}
                                            height={900}
                                            loading="eager"
                                            fetchPriority="high"
                                            sizes="(min-width: 1024px) 42vw, 100vw"
                                            className="aspect-4/3 w-full object-cover"
                                        />
                                        <div className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/20 bg-primary/90 px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-lg backdrop-blur-sm">
                                            <MapPin
                                                aria-hidden="true"
                                                className="size-3.5 text-accent"
                                            />
                                            Dhaka &amp; nationwide
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Story + promise */}
                <section
                    aria-labelledby="about-story-heading"
                    className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
                >
                    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
                        <Reveal>
                            <p className="text-sm font-semibold text-primary">
                                Why we built Phirivo
                            </p>
                            <h2
                                id="about-story-heading"
                                className="mt-2 max-w-xl font-display text-2xl font-bold tracking-tight sm:text-3xl"
                            >
                                Buying second-hand shouldn&apos;t feel risky.
                            </h2>
                            <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                                Too many online marketplaces leave buyers
                                guessing about who they are paying and whether
                                an item is genuine. We built Phirivo to make
                                pre-owned shopping feel straightforward, fair,
                                and safe.
                            </p>
                            <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                                Good things deserve more than one home. We
                                bring everyday buyers and local sellers together
                                across Bangladesh so quality items stay in
                                circulation — and both sides know what to
                                expect.
                            </p>
                        </Reveal>

                        <Reveal delay={0.08}>
                            <div className="rounded-3xl border border-border bg-muted/40 p-6 sm:p-8">
                                <div className="flex items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-primary"
                                    >
                                        <HeartHandshake
                                            className="size-5"
                                            strokeWidth={1.75}
                                        />
                                    </span>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                                            Our promise
                                        </p>
                                        <h3 className="mt-0.5 font-display text-lg font-bold">
                                            Designed for lasting value
                                        </h3>
                                    </div>
                                </div>

                                <ul className="mt-6 space-y-5">
                                    {PROMISES.map(
                                        ({ icon: Icon, title, description }) => (
                                            <li
                                                key={title}
                                                className="flex gap-3.5"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card text-primary shadow-xs"
                                                >
                                                    <Icon
                                                        className="size-4"
                                                        strokeWidth={1.75}
                                                    />
                                                </span>
                                                <div className="min-w-0">
                                                    <h4 className="font-display text-sm font-semibold">
                                                        {title}
                                                    </h4>
                                                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                                                        {description}
                                                    </p>
                                                </div>
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </div>
                        </Reveal>
                    </div>
                </section>

                {/* Trust pillars */}
                <section
                    aria-labelledby="about-trust-heading"
                    className="border-y border-border bg-muted/35"
                >
                    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <Reveal className="max-w-2xl">
                            <p className="text-sm font-semibold text-primary">
                                How we earn trust
                            </p>
                            <h2
                                id="about-trust-heading"
                                className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl"
                            >
                                Built on four simple pillars
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                                Every seller, listing, payment, and review
                                passes through checks designed to protect both
                                sides.
                            </p>
                        </Reveal>

                        <StaggerContainer className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {VALUES.map(
                                ({ icon: Icon, title, description }, index) => (
                                    <StaggerItem key={title} className="h-full">
                                        <div className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md">
                                            <div className="flex items-start justify-between gap-3">
                                                <span
                                                    aria-hidden="true"
                                                    className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                                                >
                                                    <Icon
                                                        className="size-5"
                                                        strokeWidth={1.75}
                                                    />
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className="font-display text-xs font-semibold tabular-nums text-muted-foreground/70"
                                                >
                                                    {String(index + 1).padStart(
                                                        2,
                                                        "0",
                                                    )}
                                                </span>
                                            </div>
                                            <h3 className="mt-4 font-display text-base font-semibold">
                                                {title}
                                            </h3>
                                            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                                {description}
                                            </p>
                                        </div>
                                    </StaggerItem>
                                ),
                            )}
                        </StaggerContainer>
                    </div>
                </section>
            </div>
        </MotionConfig>
    );
}
