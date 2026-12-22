"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
    ArrowRight,
    ArrowUpRight,
    LayoutGrid,
    Search,
    Store,
    Tag,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";
import { fetchCategories, type ApiCategory } from "@/lib/server-api";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function CategoriesPage() {
    const [search, setSearch] = useState("");
    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
        staleTime: 5 * 60 * 1000,
    });

    const query = search.trim().toLowerCase();
    const allCategories = categoriesQuery.data ?? [];
    const filteredCategories = query
        ? allCategories.filter(
              (category) =>
                  category.name.toLowerCase().includes(query) ||
                  (category.description || "").toLowerCase().includes(query),
          )
        : allCategories;

    return (
        <MotionConfig reducedMotion="user">
            <main className="min-h-[75vh] overflow-x-clip bg-background">
                {/* Branded header band */}
                <section className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: EASE_OUT }}
                            className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]"
                        >
                            <div>
                                <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-xs font-medium text-primary-foreground/95">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-accent"
                                    />
                                    Explore Phirivo
                                </p>
                                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                    Browse by category
                                </h1>
                                <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/80 sm:text-base">
                                    Jump straight into the items you care about
                                    most from verified community sellers.
                                </p>
                            </div>

                            {/* Live category filter input */}
                            <div className="relative flex items-center rounded-2xl border border-primary-foreground/15 bg-background/95 p-2 text-foreground shadow-xl backdrop-blur-md">
                                <Search
                                    aria-hidden="true"
                                    className="ml-2.5 size-4 shrink-0 text-muted-foreground"
                                />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Filter categories..."
                                    aria-label="Filter categories"
                                    className="h-10 min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:text-base"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        aria-label="Clear filter"
                                        onClick={() => setSearch("")}
                                        className="mr-1 grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="size-3.5"
                                        />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Categories grid */}
                <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            <LayoutGrid
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                            {categoriesQuery.isLoading ? (
                                "Loading categories..."
                            ) : (
                                <>
                                    <span className="font-semibold text-foreground tabular-nums">
                                        {filteredCategories.length}
                                    </span>{" "}
                                    {filteredCategories.length === 1
                                        ? "category"
                                        : "categories"}
                                    {query && " matching your search"}
                                </>
                            )}
                        </p>
                        <Link
                            href="/browse"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                        >
                            View all listings
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Link>
                    </div>

                    {categoriesQuery.isLoading ? (
                        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-2xl border border-border bg-card"
                                >
                                    <Skeleton className="aspect-square w-full rounded-none sm:aspect-16/10" />
                                    <div className="space-y-2 p-3 sm:p-4">
                                        <Skeleton className="h-4 w-24 sm:h-5" />
                                        <Skeleton className="h-3 w-full" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : categoriesQuery.isError ? (
                        <Reveal>
                            <div
                                role="alert"
                                className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-sm text-destructive"
                            >
                                Categories could not be loaded right now. Please
                                try again.
                            </div>
                        </Reveal>
                    ) : filteredCategories.length ? (
                        <StaggerContainer
                            key={query}
                            staggerDelay={0.045}
                            className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
                        >
                            {filteredCategories.map(
                                (category: ApiCategory) => (
                                    <StaggerItem
                                        key={category._id}
                                        whileHover={{ y: -4 }}
                                        transition={{
                                            type: "spring",
                                            stiffness: 350,
                                            damping: 25,
                                        }}
                                    >
                                        <Link
                                            href={`/browse?categoryId=${category._id}`}
                                            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:border-primary/35 hover:shadow-md"
                                        >
                                            <div className="relative overflow-hidden bg-muted">
                                                {category.image ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img
                                                        src={category.image}
                                                        alt={category.name}
                                                        className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 sm:aspect-16/10"
                                                    />
                                                ) : (
                                                    <div className="grid aspect-square w-full place-items-center bg-gradient-to-br from-primary/10 via-muted to-accent/10 sm:aspect-16/10">
                                                        <Tag
                                                            aria-hidden="true"
                                                            className="size-8 text-primary/60 transition-transform duration-300 group-hover:scale-110 sm:size-10"
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-1 flex-col p-3 sm:p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h2 className="line-clamp-1 font-display text-sm font-semibold text-foreground transition-colors group-hover:text-primary sm:text-lg">
                                                        {category.name}
                                                    </h2>
                                                    <span
                                                        aria-hidden="true"
                                                        className="hidden size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:grid"
                                                    >
                                                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                                                    </span>
                                                </div>
                                                {category.description && (
                                                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground sm:text-sm">
                                                        {category.description}
                                                    </p>
                                                )}
                                            </div>
                                        </Link>
                                    </StaggerItem>
                                ),
                            )}
                        </StaggerContainer>
                    ) : (
                        <Reveal>
                            <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
                                <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                                    <Search
                                        aria-hidden="true"
                                        className="size-6"
                                    />
                                </span>
                                <h2 className="mt-5 font-display text-xl font-bold">
                                    No categories match &ldquo;{search}&rdquo;
                                </h2>
                                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                                    Try another keyword or browse all approved
                                    listings directly.
                                </p>
                                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                    <Button
                                        variant="outline"
                                        className="rounded-xl"
                                        onClick={() => setSearch("")}
                                    >
                                        Clear filter
                                    </Button>
                                    <Button
                                        nativeButton={false}
                                        className="rounded-xl"
                                        render={<Link href="/browse" />}
                                    >
                                        Browse all listings
                                    </Button>
                                </div>
                            </div>
                        </Reveal>
                    )}

                    {/* Bottom CTA banner */}
                    <Reveal className="mt-12 sm:mt-16">
                        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-primary/20 bg-primary p-6 text-primary-foreground shadow-lg sm:flex-row sm:items-center sm:p-8 lg:p-10">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-accent sm:text-sm">
                                    Have something to sell?
                                </p>
                                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                    Reach buyers in every category
                                </h2>
                                <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/80">
                                    Create a verified seller account and list
                                    your items safely in minutes.
                                </p>
                            </div>
                            <Button
                                nativeButton={false}
                                variant="accent"
                                size="lg"
                                render={<Link href="/register" />}
                                className="h-11 w-full shrink-0 rounded-xl px-6 font-semibold sm:w-auto"
                            >
                                <Store aria-hidden="true" />
                                Start selling
                            </Button>
                        </div>
                    </Reveal>
                </section>
            </main>
        </MotionConfig>
    );
}
