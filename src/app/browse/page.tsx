"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
    AlertCircle,
    ArrowRight,
    ArrowUpDown,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    LayoutGrid,
    MapPin,
    RefreshCw,
    RotateCcw,
    Search,
    SearchX,
    SlidersHorizontal,
    Store,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetPortal,
    SheetTrigger,
} from "@/components/ui/sheet";
import { ListingCard } from "@/components/common/ListingCard";
import { ListingCardSkeleton } from "@/components/common/ListingCardSkeleton";
import { Reveal } from "@/components/common/MotionPrimitives";
import { fetchListings, type ListingListResponse } from "@/lib/listings";
import { fetchCategories, type ApiCategory } from "@/lib/server-api";
import { cn } from "@/lib/utils";

const CONDITIONS = [
    { value: "", label: "Any" },
    { value: "new", label: "New" },
    { value: "like-new", label: "Like new" },
    { value: "used", label: "Used" },
    { value: "refurbished", label: "Refurbished" },
] as const;

const QUICK_CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];

const SORT_OPTIONS = [
    { value: "newest", label: "Newest first" },
    { value: "popularity", label: "Most popular" },
    { value: "priceAsc", label: "Price: low to high" },
    { value: "priceDesc", label: "Price: high to low" },
] as const;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function uniqueById<T extends { _id: string }>(items: T[]): T[] {
    const seen = new Set<string>();
    return items.filter((item) => {
        if (seen.has(item._id)) return false;
        seen.add(item._id);
        return true;
    });
}

function formatFilterAmount(value: string) {
    const amount = Number(value);
    return Number.isFinite(amount)
        ? amount.toLocaleString("en-BD")
        : value;
}

function FilterPanel({
    condition,
    location,
    minPrice,
    maxPrice,
    updateFilter,
    idPrefix,
}: {
    condition: string;
    location: string;
    minPrice: string;
    maxPrice: string;
    updateFilter: (name: string, value: string) => void;
    idPrefix: string;
}) {
    return (
        <div className="space-y-5">
            <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Condition
                </p>
                <div className="flex flex-wrap gap-2">
                    {CONDITIONS.map((item) => {
                        const isSelected = condition === item.value;
                        return (
                            <button
                                key={item.value || "any"}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() =>
                                    updateFilter(
                                        "condition",
                                        isSelected && item.value
                                            ? ""
                                            : item.value,
                                    )
                                }
                                className={cn(
                                    "inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:h-10",
                                    isSelected
                                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                        : "border-border bg-background text-foreground hover:border-primary/40 hover:text-primary",
                                )}
                            >
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Price range (BDT)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                        <label
                            className="text-[11px] font-medium text-muted-foreground"
                            htmlFor={`${idPrefix}-min-price`}
                        >
                            Minimum
                        </label>
                        <Input
                            id={`${idPrefix}-min-price`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            placeholder="0"
                            value={minPrice}
                            onChange={(event) =>
                                updateFilter("minPrice", event.target.value)
                            }
                            className="h-11 rounded-xl bg-background"
                        />
                    </div>
                    <div className="space-y-1">
                        <label
                            className="text-[11px] font-medium text-muted-foreground"
                            htmlFor={`${idPrefix}-max-price`}
                        >
                            Maximum
                        </label>
                        <Input
                            id={`${idPrefix}-max-price`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            placeholder="Any"
                            value={maxPrice}
                            onChange={(event) =>
                                updateFilter("maxPrice", event.target.value)
                            }
                            className="h-11 rounded-xl bg-background"
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <label
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    htmlFor={`${idPrefix}-location`}
                >
                    Location
                </label>
                <div className="relative">
                    <MapPin
                        aria-hidden="true"
                        className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        id={`${idPrefix}-location`}
                        value={location}
                        onChange={(event) =>
                            updateFilter("location", event.target.value)
                        }
                        placeholder="City or area"
                        className="h-11 rounded-xl bg-background pl-10"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                    {QUICK_CITIES.map((city) => {
                        const isSelected =
                            location.toLowerCase() === city.toLowerCase();
                        return (
                            <button
                                key={city}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() =>
                                    updateFilter(
                                        "location",
                                        isSelected ? "" : city,
                                    )
                                }
                                className={cn(
                                    "inline-flex h-9 cursor-pointer items-center rounded-full border px-3 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                    isSelected
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-border bg-muted/40 text-muted-foreground hover:border-primary/30 hover:text-foreground",
                                )}
                            >
                                {city}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function HeroSearchForm({
    initialQuery,
    onSearch,
}: {
    initialQuery: string;
    onSearch: (query: string) => void;
}) {
    const [value, setValue] = useState(initialQuery);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onSearch(value.trim());
    }

    return (
        <form
            onSubmit={handleSubmit}
            role="search"
            className="flex w-full flex-col gap-2 rounded-2xl border border-primary-foreground/15 bg-background/95 p-2 text-foreground shadow-xl shadow-foreground/15 backdrop-blur-md sm:flex-row sm:items-center lg:max-w-xl lg:justify-self-end"
        >
            <div className="relative flex-1">
                <Search
                    aria-hidden="true"
                    className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="Search phones, cameras, books..."
                    aria-label="Search listings"
                    autoComplete="off"
                    enterKeyHint="search"
                    className="h-11 border-0 bg-transparent pl-10 pr-10 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:h-12 sm:text-base"
                />
                {value && (
                    <button
                        type="button"
                        aria-label="Clear search text"
                        onClick={() => {
                            setValue("");
                            onSearch("");
                        }}
                        className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        <X aria-hidden="true" className="size-3.5" />
                    </button>
                )}
            </div>
            <Button
                type="submit"
                size="lg"
                className="h-11 shrink-0 rounded-xl px-5 font-semibold sm:h-12 sm:px-6"
            >
                Search
                <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
        </form>
    );
}

function BrowseContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const urlQuery = (searchParams.get("q") || "").trim();
    const categoryId =
        searchParams.get("categoryId") ||
        searchParams.get("category") ||
        "";
    const rawCondition = searchParams.get("condition") || "";
    const condition = CONDITIONS.some(
        (item) => item.value !== "" && item.value === rawCondition,
    )
        ? rawCondition
        : "";
    const location = searchParams.get("location") || "";
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    const rawSort = searchParams.get("sort") || "newest";
    const sort = SORT_OPTIONS.some((option) => option.value === rawSort)
        ? rawSort
        : "newest";
    const parsedPage = Number.parseInt(
        searchParams.get("page") || "1",
        10,
    );
    const page =
        Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
        staleTime: 5 * 60 * 1000,
    });

    const listingsParams = new URLSearchParams();
    if (urlQuery) listingsParams.set("q", urlQuery);
    if (categoryId) listingsParams.set("categoryId", categoryId);
    if (condition) listingsParams.set("condition", condition);
    if (location) listingsParams.set("location", location);
    if (minPrice) listingsParams.set("minPrice", minPrice);
    if (maxPrice) listingsParams.set("maxPrice", maxPrice);
    if (sort !== "newest") listingsParams.set("sort", sort);
    if (page > 1) listingsParams.set("page", String(page));
    listingsParams.set("limit", "12");

    const listingsQuery = useQuery({
        queryKey: ["listings", "browse", listingsParams.toString()],
        queryFn: () => fetchListings(listingsParams),
        placeholderData: (previous) => previous,
    });

    function navigateWithParams(
        mutate: (next: URLSearchParams) => void,
        mode: "replace" | "push" = "replace",
    ) {
        const next = new URLSearchParams(searchParams.toString());
        mutate(next);
        const queryString = next.toString();
        const href = queryString ? `/browse?${queryString}` : "/browse";
        if (mode === "push") {
            router.push(href);
        } else {
            router.replace(href, { scroll: false });
        }
    }

    function updateFilters(changes: Array<[string, string]>) {
        navigateWithParams((next) => {
            for (const [name, value] of changes) {
                if (name === "categoryId") {
                    next.delete("category");
                }
                if (name === "sort" && (!value || value === "newest")) {
                    next.delete("sort");
                } else if (value) {
                    next.set(name, value);
                } else {
                    next.delete(name);
                }
            }
            next.delete("page");
        });
    }

    function updateFilter(name: string, value: string) {
        updateFilters([[name, value]]);
    }

    function goToPage(nextPage: number) {
        navigateWithParams(
            (next) => {
                if (nextPage <= 1) next.delete("page");
                else next.set("page", String(nextPage));
            },
            "push",
        );
    }

    function clearPanelFilters() {
        updateFilters([
            ["condition", ""],
            ["location", ""],
            ["minPrice", ""],
            ["maxPrice", ""],
        ]);
    }

    function resetAll() {
        navigateWithParams((next) => {
            for (const key of [
                "q",
                "categoryId",
                "category",
                "condition",
                "location",
                "minPrice",
                "maxPrice",
                "page",
            ]) {
                next.delete(key);
            }
        });
    }

    const data = listingsQuery.data as ListingListResponse | undefined;
    const categories = categoriesQuery.data as ApiCategory[] | undefined;
    const categoryList = categories ? uniqueById(categories) : [];
    const listings = data ? uniqueById(data.listings) : [];

    const panelFilterCount = [
        Boolean(condition),
        Boolean(location),
        Boolean(minPrice || maxPrice),
    ].filter(Boolean).length;

    const mobileChips: Array<{
        key: string;
        label: string;
        onRemove: () => void;
    }> = [];
    if (condition) {
        mobileChips.push({
            key: "condition",
            label: `Condition: ${condition.replace("-", " ")}`,
            onRemove: () => updateFilter("condition", ""),
        });
    }
    if (location) {
        mobileChips.push({
            key: "location",
            label: `Location: ${location}`,
            onRemove: () => updateFilter("location", ""),
        });
    }
    if (minPrice || maxPrice) {
        const min = minPrice ? formatFilterAmount(minPrice) : null;
        const max = maxPrice ? formatFilterAmount(maxPrice) : null;
        mobileChips.push({
            key: "price",
            label:
                min && max
                    ? `Price: ${min} – ${max} BDT`
                    : min
                      ? `Price: ${min}+ BDT`
                      : `Price: up to ${max} BDT`,
            onRemove: () =>
                updateFilters([
                    ["minPrice", ""],
                    ["maxPrice", ""],
                ]),
        });
    }

    const hasAnyActiveFilter = Boolean(
        urlQuery || categoryId || panelFilterCount > 0,
    );

    let resultsSummary = "Listings";
    if (listingsQuery.isLoading) {
        resultsSummary = "Loading listings...";
    } else if (listingsQuery.isError) {
        resultsSummary = "Listings unavailable";
    } else if (data) {
        if (data.total === 0) {
            resultsSummary = "No listings found";
        } else if (data.total > listings.length) {
            resultsSummary = `Showing ${listings.length} of ${data.total.toLocaleString("en-BD")} listings`;
        } else {
            resultsSummary = `${data.total.toLocaleString("en-BD")} ${
                data.total === 1 ? "listing" : "listings"
            }`;
        }
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="min-h-[75vh] overflow-x-clip bg-background pb-16">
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
                                    Marketplace
                                </p>
                                <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                    Browse listings
                                </h1>
                                <p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/80 sm:text-base">
                                    Search verified pre-owned finds from
                                    approved sellers across Bangladesh.
                                </p>
                            </div>

                            <HeroSearchForm
                                key={urlQuery}
                                initialQuery={urlQuery}
                                onSearch={(query) => updateFilter("q", query)}
                            />
                        </motion.div>
                    </div>
                </section>

                {/* Single category selector */}
                {(categoriesQuery.isLoading || categoryList.length > 0) && (
                    <section
                        aria-label="Browse by category"
                        className="relative z-10 mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8"
                    >
                        <div className="rounded-2xl border border-border bg-card p-2 shadow-lg shadow-primary/10">
                            <div
                                role="group"
                                aria-label="Filter by category"
                                className="hide-scrollbar flex items-center gap-1.5 overflow-x-auto overscroll-x-contain px-0.5 py-0.5"
                            >
                                <button
                                    type="button"
                                    aria-pressed={!categoryId}
                                    onClick={() =>
                                        updateFilter("categoryId", "")
                                    }
                                    className={cn(
                                        "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:text-sm",
                                        !categoryId
                                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                            : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                    )}
                                >
                                    <LayoutGrid
                                        aria-hidden="true"
                                        className="size-3.5"
                                    />
                                    All items
                                </button>

                                {categoriesQuery.isLoading
                                    ? Array.from({ length: 4 }).map(
                                          (_, index) => (
                                              <Skeleton
                                                  key={index}
                                                  className="h-10 w-24 shrink-0 rounded-full"
                                              />
                                          ),
                                      )
                                    : categoryList.map((category) => {
                                          const isSelected =
                                              categoryId === category._id;
                                          return (
                                              <button
                                                  key={category._id}
                                                  type="button"
                                                  aria-pressed={isSelected}
                                                  onClick={() =>
                                                      updateFilter(
                                                          "categoryId",
                                                          isSelected
                                                              ? ""
                                                              : category._id,
                                                      )
                                                  }
                                                  className={cn(
                                                      "inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full border px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:text-sm",
                                                      isSelected
                                                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                                          : "border-border bg-background text-foreground hover:border-primary/40 hover:text-primary",
                                                  )}
                                              >
                                                  {category.name}
                                              </button>
                                          );
                                      })}
                            </div>
                        </div>
                    </section>
                )}

                {/* Filter sidebar + results */}
                <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8">
                    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
                        <aside
                            aria-label="Filters"
                            className="hidden lg:block"
                        >
                            <div className="sticky top-22 rounded-2xl border border-border bg-card p-5 shadow-xs">
                                <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
                                    <h2 className="flex items-center gap-2 font-display text-base font-semibold">
                                        <SlidersHorizontal
                                            aria-hidden="true"
                                            className="size-4 text-primary"
                                        />
                                        Filters
                                    </h2>
                                    {panelFilterCount > 0 && (
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                                            {panelFilterCount}
                                        </span>
                                    )}
                                </div>

                                <FilterPanel
                                    condition={condition}
                                    location={location}
                                    minPrice={minPrice}
                                    maxPrice={maxPrice}
                                    updateFilter={updateFilter}
                                    idPrefix="desktop"
                                />

                                {panelFilterCount > 0 && (
                                    <div className="mt-5 border-t border-border pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={clearPanelFilters}
                                            className="h-11 w-full rounded-xl bg-background"
                                        >
                                            <RotateCcw
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Clear filters
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </aside>

                        <section
                            id="browse-results"
                            aria-labelledby="browse-results-heading"
                            aria-busy={listingsQuery.isFetching}
                            className="min-w-0"
                        >
                            <h2
                                id="browse-results-heading"
                                className="sr-only"
                            >
                                Listing results
                            </h2>

                            {/* Results toolbar */}
                            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
                                <p className="text-sm text-muted-foreground">
                                    {resultsSummary}
                                </p>

                                <div className="flex w-full items-center gap-2 sm:w-auto">
                                    <Sheet
                                        open={mobileFiltersOpen}
                                        onOpenChange={setMobileFiltersOpen}
                                    >
                                        <SheetTrigger
                                            render={
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className={cn(
                                                        "h-11 shrink-0 rounded-full bg-background px-4 lg:hidden",
                                                        panelFilterCount > 0 &&
                                                            "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10",
                                                    )}
                                                >
                                                    <SlidersHorizontal
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Filters
                                                    {panelFilterCount >
                                                        0 && (
                                                        <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                                                            {
                                                                panelFilterCount
                                                            }
                                                        </span>
                                                    )}
                                                </Button>
                                            }
                                        />
                                        <SheetPortal>
                                            <SheetBackdrop className="bg-black/30 backdrop-blur-[2px]" />
                                            <SheetContent
                                                side="left"
                                                className="flex h-dvh w-[min(92vw,22rem)] flex-col p-0"
                                            >
                                                <DialogPrimitive.Title className="sr-only">
                                                    Listing filters
                                                </DialogPrimitive.Title>
                                                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                                                    <p className="flex items-center gap-2 font-display text-base font-semibold">
                                                        <SlidersHorizontal
                                                            aria-hidden="true"
                                                            className="size-4 text-primary"
                                                        />
                                                        Filters
                                                    </p>
                                                    <SheetClose
                                                        render={
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label="Close filters"
                                                                className="size-11 rounded-full"
                                                            >
                                                                <X
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </Button>
                                                        }
                                                    />
                                                </div>
                                                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                                                    <FilterPanel
                                                        condition={condition}
                                                        location={location}
                                                        minPrice={minPrice}
                                                        maxPrice={maxPrice}
                                                        updateFilter={
                                                            updateFilter
                                                        }
                                                        idPrefix="mobile"
                                                    />
                                                </div>
                                                <div className="flex gap-2 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                                    {panelFilterCount >
                                                        0 && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            onClick={
                                                                clearPanelFilters
                                                            }
                                                            className="h-11 flex-1 rounded-xl bg-background"
                                                        >
                                                            <RotateCcw
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            Clear
                                                        </Button>
                                                    )}
                                                    <SheetClose
                                                        render={
                                                            <Button className="h-11 flex-1 rounded-xl font-semibold">
                                                                Show results
                                                            </Button>
                                                        }
                                                    />
                                                </div>
                                            </SheetContent>
                                        </SheetPortal>
                                    </Sheet>

                                    <div className="relative min-w-0 flex-1 sm:flex-none">
                                        <ArrowUpDown
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <select
                                            value={sort}
                                            onChange={(event) =>
                                                updateFilter(
                                                    "sort",
                                                    event.target.value,
                                                )
                                            }
                                            aria-label="Sort listings"
                                            className="h-11 w-full cursor-pointer appearance-none rounded-full border border-border bg-background pl-9 pr-8 text-sm font-medium text-foreground outline-none transition-colors hover:border-primary/35 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-auto sm:min-w-44"
                                        >
                                            {SORT_OPTIONS.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown
                                            aria-hidden="true"
                                            className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Mobile-only applied filter summary; desktop filters stay visible in sidebar */}
                            {mobileChips.length > 0 && (
                                <div className="mt-3 flex flex-wrap items-center gap-2 lg:hidden">
                                    {mobileChips.map((chip) => (
                                        <button
                                            key={chip.key}
                                            type="button"
                                            onClick={chip.onRemove}
                                            aria-label={`Remove filter: ${chip.label}`}
                                            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium capitalize text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                        >
                                            {chip.label}
                                            <X
                                                aria-hidden="true"
                                                className="size-3"
                                            />
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={clearPanelFilters}
                                        className="inline-flex min-h-9 cursor-pointer items-center rounded-full px-2.5 text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            )}

                            {/* Result states */}
                            {listingsQuery.isLoading ? (
                                <div
                                    role="status"
                                    aria-label="Loading listings"
                                    className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3"
                                >
                                    {Array.from({ length: 6 }).map(
                                        (_, index) => (
                                            <ListingCardSkeleton key={index} />
                                        ),
                                    )}
                                </div>
                            ) : listingsQuery.isError ? (
                                <Reveal>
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
                                            Could not load listings
                                        </h3>
                                        <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
                                            Something went wrong while fetching
                                            results. Please try again.
                                        </p>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                void listingsQuery.refetch();
                                            }}
                                            disabled={
                                                listingsQuery.isFetching
                                            }
                                            className="mt-5 h-11 rounded-xl bg-background px-5"
                                        >
                                            <RefreshCw
                                                aria-hidden="true"
                                                className={cn(
                                                    "size-3.5",
                                                    listingsQuery.isFetching &&
                                                        "animate-spin motion-reduce:animate-none",
                                                )}
                                            />
                                            {listingsQuery.isFetching
                                                ? "Retrying..."
                                                : "Try again"}
                                        </Button>
                                    </div>
                                </Reveal>
                            ) : listings.length > 0 ? (
                                <>
                                    <div
                                        className={cn(
                                            "mt-4 grid grid-cols-2 gap-3 transition-opacity duration-200 sm:gap-4 xl:grid-cols-3",
                                            listingsQuery.isFetching &&
                                                "opacity-60",
                                        )}
                                    >
                                        {listings.map((listing) => (
                                            <ListingCard
                                                key={listing._id}
                                                listing={listing}
                                            />
                                        ))}
                                    </div>

                                    {data && data.totalPages > 1 && (
                                        <nav
                                            aria-label="Pagination"
                                            className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-3 sm:flex-row sm:px-4"
                                        >
                                            <Button
                                                type="button"
                                                variant="outline"
                                                aria-label="Previous page"
                                                className="h-11 w-full rounded-xl bg-background px-4 sm:w-auto"
                                                disabled={page <= 1}
                                                onClick={() =>
                                                    goToPage(page - 1)
                                                }
                                            >
                                                <ChevronLeft
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                                <span className="hidden sm:inline">
                                                    Previous
                                                </span>
                                            </Button>

                                            <span className="rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-foreground tabular-nums">
                                                Page {page} of{" "}
                                                {data.totalPages}
                                            </span>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                aria-label="Next page"
                                                className="h-11 w-full rounded-xl bg-background px-4 sm:w-auto"
                                                disabled={
                                                    page >= data.totalPages
                                                }
                                                onClick={() =>
                                                    goToPage(page + 1)
                                                }
                                            >
                                                <span className="hidden sm:inline">
                                                    Next
                                                </span>
                                                <ChevronRight
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </Button>
                                        </nav>
                                    )}
                                </>
                            ) : (
                                <Reveal>
                                    <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
                                        <span
                                            aria-hidden="true"
                                            className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
                                        >
                                            <SearchX className="size-6" />
                                        </span>
                                        <h3 className="mt-4 font-display text-xl font-bold">
                                            {urlQuery
                                                ? "No listings match your search"
                                                : hasAnyActiveFilter
                                                  ? "No matching listings"
                                                  : "No listings available yet"}
                                        </h3>
                                        <p className="mt-2 max-w-md break-words text-sm leading-6 text-muted-foreground">
                                            {urlQuery
                                                ? `We couldn't find anything for “${urlQuery}”. Try a different keyword or remove a filter.`
                                                : hasAnyActiveFilter
                                                  ? "Try removing a filter or broadening your price range."
                                                  : "There are no approved listings to show right now. Check back soon or list something of your own."}
                                        </p>
                                        <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                                            {hasAnyActiveFilter && (
                                                <Button
                                                    type="button"
                                                    onClick={resetAll}
                                                    className="h-11 rounded-xl px-5"
                                                >
                                                    <RotateCcw
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Clear search &amp; filters
                                                </Button>
                                            )}
                                            <Button
                                                nativeButton={false}
                                                variant="outline"
                                                className="h-11 rounded-xl bg-background px-5"
                                                render={
                                                    <Link href="/register" />
                                                }
                                            >
                                                <Store
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                                Sell an item
                                            </Button>
                                        </div>
                                    </div>
                                </Reveal>
                            )}
                        </section>
                    </div>
                </div>
            </main>
        </MotionConfig>
    );
}

export default function BrowsePage() {
    return (
        <Suspense fallback={<div className="min-h-[75vh] bg-background" />}>
            <BrowseContent />
        </Suspense>
    );
}
