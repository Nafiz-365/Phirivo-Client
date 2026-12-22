"use client";

import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight,
    BadgeCheck,
    CreditCard,
    Leaf,
    MessageSquareText,
    Search,
    ShieldCheck,
    Store,
    Users,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { PhirivoMark } from "@/components/common/PhirivoMark";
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
            "Designed for everyday buyers and sellers across Bangladesh — simple to browse, fair to sell, easy to trust.",
    },
    {
        icon: ShieldCheck,
        title: "Accountability built in",
        description:
            "From identity verification to delivery confirmation, every step leaves a clear trail for both sides.",
    },
] as const;

export default function AboutPage() {
    return (
        <MotionConfig reducedMotion="user">
            <main className="min-h-[75vh] overflow-x-clip bg-background">
                {/* Branded hero band */}
                <section className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: EASE_OUT }}
                            className="max-w-3xl"
                        >
                            <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3.5 py-1 text-xs font-medium text-primary-foreground/95 sm:text-sm">
                                <span
                                    aria-hidden="true"
                                    className="size-1.5 rounded-full bg-accent"
                                />
                                About Phirivo
                            </p>
                            <h1 className="mt-4 font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
                                A second life for{" "}
                                <span className="text-accent">good things.</span>
                            </h1>
                            <p className="mt-5 max-w-2xl text-sm leading-7 text-primary-foreground/85 sm:text-lg sm:leading-8">
                                Phirivo is a community marketplace in Bangladesh
                                built around trust. We help everyday buyers and
                                verified sellers pass along quality pre-owned
                                goods with confidence.
                            </p>
                            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                                <Button
                                    nativeButton={false}
                                    size="lg"
                                    variant="accent"
                                    className="h-11 rounded-xl px-6 font-semibold"
                                    render={<Link href="/browse" />}
                                >
                                    <Search aria-hidden="true" />
                                    Explore listings
                                </Button>
                                <Button
                                    nativeButton={false}
                                    size="lg"
                                    variant="outline"
                                    className="h-11 rounded-xl border-primary-foreground/30 bg-primary-foreground/10 px-6 text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/20 hover:text-primary-foreground"
                                    render={<Link href="/contact" />}
                                >
                                    Contact us
                                    <ArrowRight aria-hidden="true" />
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Story split section */}
                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                        <Reveal x={-20} y={0}>
                            <div className="relative overflow-hidden rounded-3xl border border-border bg-muted shadow-sm">
                                <Image
                                    src="/images/phirivo-clothing-racks.jpg"
                                    alt="Curated pre-owned clothing displayed on wooden racks"
                                    width={1200}
                                    height={900}
                                    className="aspect-4/3 w-full object-cover"
                                />
                                <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-border/60 bg-background/95 px-4 py-3 shadow-md backdrop-blur-sm">
                                    <PhirivoMark className="size-9" animated />
                                    <div>
                                        <p className="font-display text-sm font-bold text-foreground">
                                            Give it a second life
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Curated local commerce
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </Reveal>

                        <Reveal x={20} y={0} delay={0.08}>
                            <p className="text-sm font-semibold text-primary">
                                Why we built Phirivo
                            </p>
                            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                Buying second-hand shouldn&apos;t feel risky.
                            </h2>
                            <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
                                Too many online marketplaces leave buyers
                                guessing about who they are paying and whether
                                an item is genuine. We built Phirivo to change
                                that with clear moderation, verified sellers,
                                and protected BDT checkout.
                            </p>
                            <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
                                Every feature — from private identity document
                                review to delivered-order-only reviews — exists
                                to make passing on great items feel straightforward
                                and safe.
                            </p>
                            <div className="mt-6 flex flex-wrap gap-2.5">
                                {[
                                    "Dhaka & nationwide",
                                    "BDT Stripe checkout",
                                    "Manual moderation",
                                ].map((pill) => (
                                    <span
                                        key={pill}
                                        className="rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary"
                                    >
                                        {pill}
                                    </span>
                                ))}
                            </div>
                        </Reveal>
                    </div>
                </section>

                {/* Core values */}
                <section className="border-y border-border bg-muted/35">
                    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <Reveal className="max-w-xl">
                            <p className="text-sm font-semibold text-primary">
                                How we earn trust
                            </p>
                            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                Built on four simple pillars
                            </h2>
                        </Reveal>

                        <StaggerContainer className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {VALUES.map(({ icon: Icon, title, description }) => (
                                <StaggerItem
                                    key={title}
                                    whileHover={{ y: -4 }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 350,
                                        damping: 25,
                                    }}
                                    className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-primary/30 hover:shadow-md"
                                >
                                    <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <Icon
                                            aria-hidden="true"
                                            className="size-5"
                                            strokeWidth={1.75}
                                        />
                                    </span>
                                    <h3 className="mt-4 font-display text-base font-semibold">
                                        {title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                        {description}
                                    </p>
                                </StaggerItem>
                            ))}
                        </StaggerContainer>
                    </div>
                </section>

                {/* Community commitment */}
                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                    <Reveal className="max-w-xl">
                        <p className="text-sm font-semibold text-primary">
                            Our commitment
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                            Designed for lasting value
                        </h2>
                    </Reveal>

                    <StaggerContainer className="mt-8 grid gap-5 md:grid-cols-3">
                        {PROMISES.map(({ icon: Icon, title, description }) => (
                            <StaggerItem
                                key={title}
                                className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/25"
                            >
                                <span className="grid size-10 place-items-center rounded-xl bg-accent/15 text-accent-foreground">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-5 text-primary"
                                        strokeWidth={1.75}
                                    />
                                </span>
                                <h3 className="mt-4 font-display text-lg font-semibold">
                                    {title}
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                    {description}
                                </p>
                            </StaggerItem>
                        ))}
                    </StaggerContainer>
                </section>

                {/* Bottom CTA banner */}
                <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
                    <Reveal>
                        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-primary/20 bg-primary p-6 text-primary-foreground shadow-lg sm:flex-row sm:items-center sm:p-8 lg:p-10">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-accent sm:text-sm">
                                    Join Phirivo
                                </p>
                                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                    Ready to buy or sell safely?
                                </h2>
                                <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/80">
                                    Browse verified listings today or apply to
                                    open your seller account in minutes.
                                </p>
                            </div>
                            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                                <Button
                                    nativeButton={false}
                                    variant="accent"
                                    size="lg"
                                    render={<Link href="/register" />}
                                    className="h-11 rounded-xl px-6 font-semibold"
                                >
                                    <Store aria-hidden="true" />
                                    Start selling
                                </Button>
                                <Button
                                    nativeButton={false}
                                    variant="outline"
                                    size="lg"
                                    render={<Link href="/browse" />}
                                    className="h-11 rounded-xl border-primary-foreground/30 bg-primary-foreground/10 px-6 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
                                >
                                    Browse listings
                                </Button>
                            </div>
                        </div>
                    </Reveal>
                </section>
            </main>
        </MotionConfig>
    );
}
