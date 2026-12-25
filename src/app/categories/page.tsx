"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
    AlertCircle,
    ArrowRight,
    ArrowUpRight,
    LayoutGrid,
    RefreshCw,
    Search,
    SearchX,
    Tag,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchCategories, type ApiCategory } from "@/lib/server-api";
import { cn } from "@/lib/utils";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function uniqueById<T extends { _id: string }>(items: T[]): T[] {
    const seen = new Set<string>();
    return items.filter((item) => {
        if (seen.has(item._id)) return false;
        seen.add(item._id);
        return true;
    });
}

export default function CategoriesPage() {
    const [search, setSearch] = useState("");
    const searchInputRef = useRef<HTMLInputElement>(null);

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
        staleTime: 5 * 60 * 1000,
    });

    const query = search.trim().toLowerCase();
    const allCategories = categoriesQuery.data
        ? uniqueById(categoriesQuery.data).filter(
              (category: ApiCategory) => category.isActive !== false,
          )
        : [];
    const filteredCategories = query
        ? allCategories.filter(
              (category) =>
                  category.name.toLowerCase().includes(query) ||
                  (category.description || "").toLowerCase().includes(query),
          )
        : allCategories;

    function clearSearch() {
        setSearch("");
        searchInputRef.current?.focus();
    }

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-[75vh] overflow-x-clip bg-background pb-16">
                {/* Compact search-first hero */}
                <section className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-28 -left-20 size-64 rounded-full bg-accent/10 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, ease: EASE_OUT }}
                            className="grid items-center gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10"
                        >
                            <div>
                                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/70">
                                    <span
                                        aria-hidden="true"
                                        className="h-px w-5 bg-accent"
                                    />
                                    Category directory
                                </p>
                                <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                    Browse by category
                                </h1>
                                <p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/80 sm:text-base">
                                    Explore curated categories and jump straight
                                    to the things you want from verified
                                    sellers.
                                </p>
                            </div>

                            <form
                                role="search"
                                onSubmit={(event) => event.preventDefault()}
                                className="flex w-full items-center rounded-2xl border border-primary-foreground/15 bg-background/95 p-2 text-foreground shadow-xl shadow-foreground/15 backdrop-blur-md lg:max-w-xl lg:justify-self-end"
                            >
                                <div className="relative flex-1">
                                    <Search
                                        aria-hidden="true"
                                        className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                    />
                                    <Input
                                        ref={searchInputRef}
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            if (
                                                event.key === "Escape" &&
                                                search
                                            ) {
                                                event.preventDefault();
                                                clearSearch();
                                            }
                                        }}
                                        placeholder="Search categories..."
                                        aria-label="Search categories"
                                        autoComplete="off"
                                        enterKeyHint="search"
                                        className="h-11 border-0 bg-transparent pl-10 pr-10 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:h-12 sm:text-base"
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            aria-label="Clear category search"
                                            onClick={clearSearch}
                                            className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                        >
                                            <X
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                        </button>
                                    )}
                                </div>
                            </form>
                        </motion.div>
                    </div>
                </section>

                {/* Category results */}
                <section
                    aria-labelledby="categories-heading"
                    className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8"
                >
                    <h2 id="categories-heading" className="sr-only">
                        Category results
                    </h2>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 shadow-xs sm:gap-3 sm:p-4">
                        <p
                            aria-live="polite"
                            className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground sm:gap-2.5"
                        >
                            <span
                                aria-hidden="true"
                                className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:size-9 sm:rounded-xl"
                            >
                                <LayoutGrid className="size-4" />
                            </span>
                            <span className="min-w-0">
                                {categoriesQuery.isLoading ? (
                                    "Loading categories..."
                                ) : categoriesQuery.isError ? (
                                    "Categories unavailable"
                                ) : query ? (
                                    <>
                                        <span className="font-semibold text-foreground tabular-nums">
                                            {filteredCategories.length}
                                        </span>{" "}
                                        of{" "}
                                        <span className="font-semibold text-foreground tabular-nums">
                                            {allCategories.length}
                                        </span>{" "}
                                        {allCategories.length === 1
                                            ? "category"
                                            : "categories"}
                                    </>
                                ) : (
                                    <>
                                        <span className="font-semibold text-foreground tabular-nums">
                                            {filteredCategories.length}
                                        </span>{" "}
                                        {filteredCategories.length === 1
                                            ? "category"
                                            : "categories"}
                                    </>
                                )}
                            </span>
                        </p>

                        <Button
                            nativeButton={false}
                            variant="outline"
                            className="h-11 shrink-0 rounded-full bg-background px-3.5 sm:px-4"
                            render={<Link href="/browse" />}
                        >
                            View all listings
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-4"
                            />
                        </Button>
                    </div>

                    {categoriesQuery.isLoading ? (
                        <div
                            role="status"
                            aria-label="Loading categories"
                            className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
                        >
                            {Array.from({ length: 8 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-2xl border border-border bg-card"
                                >
                                    <Skeleton className="aspect-[4/3] w-full rounded-none sm:aspect-[16/10]" />
                                    <div className="space-y-2 p-3.5 sm:p-4">
                                        <Skeleton className="h-4 w-24 sm:h-5" />
                                        <Skeleton className="h-3 w-full" />
                                        <Skeleton className="hidden h-3 w-2/3 sm:block" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : categoriesQuery.isError ? (
                        <div
                            role="alert"
                            className="mt-4 flex flex-col items-center rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-12 text-center"
                        >
                            <span
                                aria-hidden="true"
                                className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive"
                            >
                                <AlertCircle className="size-5" />
                            </span>
                            <h3 className="mt-4 font-display text-lg font-bold">
                                Could not load categories
                            </h3>
                            <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
                                Something went wrong while fetching categories.
                                Please try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    void categoriesQuery.refetch();
                                }}
                                disabled={categoriesQuery.isFetching}
                                className="mt-5 h-11 rounded-xl bg-background px-5"
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-3.5",
                                        categoriesQuery.isFetching &&
                                            "animate-spin motion-reduce:animate-none",
                                    )}
                                />
                                {categoriesQuery.isFetching
                                    ? "Retrying..."
                                    : "Try again"}
                            </Button>
                        </div>
                    ) : filteredCategories.length > 0 ? (
                        <div
                            id="category-grid"
                            className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
                        >
                            {filteredCategories.map(
                                (category: ApiCategory) => (
                                    <Link
                                        key={category._id}
                                        href={`/browse?categoryId=${category._id}`}
                                        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                    >
                                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted sm:aspect-[16/10]">
                                            {category.image ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={category.image}
                                                    alt=""
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="grid size-full place-items-center bg-linear-to-br from-primary/10 via-muted to-accent/10">
                                                    <Tag
                                                        aria-hidden="true"
                                                        className="size-8 text-primary/60 transition-transform duration-300 group-hover:scale-110 sm:size-10"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-1 items-start justify-between gap-3 p-3.5 sm:p-4">
                                            <div className="min-w-0">
                                                <h2 className="line-clamp-2 font-display text-sm font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-lg">
                                                    {category.name}
                                                </h2>
                                                {category.description && (
                                                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
                                                        {category.description}
                                                    </p>
                                                )}
                                            </div>
                                            <span
                                                aria-hidden="true"
                                                className="mt-0.5 hidden size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:grid"
                                            >
                                                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                                            </span>
                                        </div>
                                    </Link>
                                ),
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
                            <span
                                aria-hidden="true"
                                className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
                            >
                                <SearchX className="size-6" />
                            </span>
                            <h3 className="mt-4 max-w-full wrap-break-word font-display text-xl font-bold">
                                {query
                                    ? `No categories match “${search.trim()}”`
                                    : "No categories available yet"}
                            </h3>
                            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                                {query
                                    ? "Try a different keyword, or clear your search above to see all categories."
                                    : "Categories will appear here once they are added. You can browse all listings in the meantime."}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </MotionConfig>
    );
}
