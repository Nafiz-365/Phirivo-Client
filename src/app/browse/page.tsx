"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    MapPin,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Store,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";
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

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function FilterPanel({
    categories,
    categoryId,
    condition,
    location,
    minPrice,
    maxPrice,
    activeFilterCount,
    updateFilter,
    clearFilters,
    idPrefix,
}: {
    categories?: ApiCategory[];
    categoryId: string;
    condition: string;
    location: string;
    minPrice: string;
    maxPrice: string;
    activeFilterCount: number;
    updateFilter: (name: string, value: string) => void;
    clearFilters: () => void;
    idPrefix: string;
}) {
    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <label
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    htmlFor={`${idPrefix}-category`}
                >
                    Category
                </label>
                <select
                    id={`${idPrefix}-category`}
                    value={categoryId}
                    onChange={(event) =>
                        updateFilter("categoryId", event.target.value)
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                >
                    <option value="">All categories</option>
                    {categories?.map((category) => (
                        <option key={category._id} value={category._id}>
                            {category.name}
                        </option>
                    ))}
                </select>
            </div>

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
                                    updateFilter("condition", item.value)
                                }
                                className={cn(
                                    "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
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
                            Min
                        </label>
                        <Input
                            id={`${idPrefix}-min-price`}
                            type="number"
                            min="0"
                            placeholder="0"
                            value={minPrice}
                            onChange={(event) =>
                                updateFilter("minPrice", event.target.value)
                            }
                            className="h-10 rounded-xl"
                        />
                    </div>
                    <div className="space-y-1">
                        <label
                            className="text-[11px] font-medium text-muted-foreground"
                            htmlFor={`${idPrefix}-max-price`}
                        >
                            Max
                        </label>
                        <Input
                            id={`${idPrefix}-max-price`}
                            type="number"
                            min="0"
                            placeholder="Any"
                            value={maxPrice}
                            onChange={(event) =>
                                updateFilter("maxPrice", event.target.value)
                            }
                            className="h-10 rounded-xl"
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
                        className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        id={`${idPrefix}-location`}
                        value={location}
                        onChange={(event) =>
                            updateFilter("location", event.target.value)
                        }
                        placeholder="City or area"
                        className="h-10 rounded-xl pl-9"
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
                                onClick={() =>
                                    updateFilter(
                                        "location",
                                        isSelected ? "" : city,
                                    )
                                }
                                className={cn(
                                    "cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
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

            {activeFilterCount > 0 && (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full rounded-xl"
                    onClick={clearFilters}
                >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Reset filters ({activeFilterCount})
                </Button>
            )}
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
            className="flex flex-col gap-2 rounded-2xl border border-primary-foreground/15 bg-background/95 p-2 text-foreground shadow-xl backdrop-blur-md sm:flex-row"
        >
            <div className="relative flex-1">
                <Search
                    aria-hidden="true"
                    className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="Search phones, cameras, books, fashion..."
                    aria-label="Search listings"
                    className="h-11 border-0 bg-transparent pl-10 pr-9 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:text-base"
                />
                {value && (
                    <button
                        type="button"
                        aria-label="Clear search text"
                        onClick={() => {
                            setValue("");
                            onSearch("");
                        }}
                        className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <X aria-hidden="true" className="size-3.5" />
                    </button>
                )}
            </div>
            <Button
                type="submit"
                size="lg"
                className="h-11 shrink-0 rounded-xl px-6 font-semibold"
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

    const urlQuery = searchParams.get("q") || "";
    const categoryId =
        searchParams.get("categoryId") ||
        searchParams.get("category") ||
        "";
    const condition = searchParams.get("condition") || "";
    const location = searchParams.get("location") || "";
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    const sort = searchParams.get("sort") || "newest";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));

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
    listingsParams.set("sort", sort);
    listingsParams.set("page", String(page));
    listingsParams.set("limit", "12");

    const listingsQuery = useQuery({
        queryKey: ["listings", "browse", listingsParams.toString()],
        queryFn: () => fetchListings(listingsParams),
        placeholderData: (previous) => previous,
    });

    function updateFilter(name: string, value: string) {
        const next = new URLSearchParams(searchParams.toString());
        if (name === "categoryId") {
            next.delete("category");
        }
        if (value) next.set(name, value);
        else next.delete(name);
        next.set("page", "1");
        router.replace(`/browse?${next.toString()}`);
    }

    function goToPage(nextPage: number) {
        const next = new URLSearchParams(searchParams.toString());
        next.set("page", String(nextPage));
        router.push(`/browse?${next.toString()}`);
    }

    function clearFilters() {
        setMobileFiltersOpen(false);
        router.push("/browse");
    }

    const data = listingsQuery.data as ListingListResponse | undefined;
    const categories = categoriesQuery.data as ApiCategory[] | undefined;

    const selectedCategoryName = categories?.find(
        (category) => category._id === categoryId,
    )?.name;

    const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (urlQuery) {
        activeChips.push({
            key: "q",
            label: `"${urlQuery}"`,
            onRemove: () => updateFilter("q", ""),
        });
    }
    if (categoryId) {
        activeChips.push({
            key: "categoryId",
            label: selectedCategoryName || "Category",
            onRemove: () => updateFilter("categoryId", ""),
        });
    }
    if (condition) {
        activeChips.push({
            key: "condition",
            label: condition.replace("-", " "),
            onRemove: () => updateFilter("condition", ""),
        });
    }
    if (location) {
        activeChips.push({
            key: "location",
            label: location,
            onRemove: () => updateFilter("location", ""),
        });
    }
    if (minPrice) {
        activeChips.push({
            key: "minPrice",
            label: `Min ${Number(minPrice).toLocaleString("en-BD")} BDT`,
            onRemove: () => updateFilter("minPrice", ""),
        });
    }
    if (maxPrice) {
        activeChips.push({
            key: "maxPrice",
            label: `Max ${Number(maxPrice).toLocaleString("en-BD")} BDT`,
            onRemove: () => updateFilter("maxPrice", ""),
        });
    }

    const sidebarFilterCount = [
        categoryId,
        condition,
        location,
        minPrice,
        maxPrice,
    ].filter(Boolean).length;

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
                            className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
                        >
                            <div>
                                <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-xs font-medium text-primary-foreground/95">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-accent"
                                    />
                                    Community marketplace
                                </p>
                                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                    Browse listings
                                </h1>
                                <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/80 sm:text-base">
                                    Explore moderated pre-owned finds from
                                    verified sellers across Bangladesh.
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

                {/* Quick swipeable category bar */}
                {categories?.length ? (
                    <section
                        aria-label="Quick category filter"
                        className="border-b border-border bg-card/70"
                    >
                        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
                            <div className="hide-scrollbar flex items-center gap-2 overflow-x-auto">
                                <button
                                    type="button"
                                    aria-pressed={!categoryId}
                                    onClick={() =>
                                        updateFilter("categoryId", "")
                                    }
                                    className={cn(
                                        "shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition-all sm:text-sm",
                                        !categoryId
                                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                            : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                    )}
                                >
                                    All items
                                </button>
                                {categories.map((category) => {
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
                                                "shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-all sm:text-sm",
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
                ) : null}

                {/* Main workspace: sticky sidebar + results grid */}
                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                    <div className="grid gap-8 lg:grid-cols-[272px_minmax(0,1fr)]">
                        {/* Desktop sticky filter card */}
                        <aside className="hidden lg:block">
                            <div className="sticky top-22 rounded-2xl border border-border bg-card p-5 shadow-xs">
                                <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
                                    <div className="flex items-center gap-2 font-display text-base font-semibold">
                                        <SlidersHorizontal
                                            aria-hidden="true"
                                            className="size-4 text-primary"
                                        />
                                        Filters
                                    </div>
                                    {sidebarFilterCount > 0 && (
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                                            {sidebarFilterCount}
                                        </span>
                                    )}
                                </div>
                                <FilterPanel
                                    categories={categories}
                                    categoryId={categoryId}
                                    condition={condition}
                                    location={location}
                                    minPrice={minPrice}
                                    maxPrice={maxPrice}
                                    activeFilterCount={sidebarFilterCount}
                                    updateFilter={updateFilter}
                                    clearFilters={clearFilters}
                                    idPrefix="desktop"
                                />
                            </div>
                        </aside>

                        {/* Results area */}
                        <div className="min-w-0">
                            {/* Toolbar: count + mobile filter button + sort */}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-medium text-muted-foreground">
                                    {data ? (
                                        <>
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {data.total.toLocaleString("en-BD")}
                                            </span>{" "}
                                            item{data.total === 1 ? "" : "s"} found
                                        </>
                                    ) : (
                                        "Searching listings..."
                                    )}
                                </p>

                                <div className="flex items-center gap-2">
                                    <Sheet
                                        open={mobileFiltersOpen}
                                        onOpenChange={setMobileFiltersOpen}
                                    >
                                        <SheetTrigger
                                            render={
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-9 rounded-full lg:hidden"
                                                >
                                                    <SlidersHorizontal
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                    Filters
                                                    {sidebarFilterCount > 0 && (
                                                        <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                                                            {sidebarFilterCount}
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
                                                                className="size-8 rounded-full"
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
                                                        categories={categories}
                                                        categoryId={categoryId}
                                                        condition={condition}
                                                        location={location}
                                                        minPrice={minPrice}
                                                        maxPrice={maxPrice}
                                                        activeFilterCount={
                                                            sidebarFilterCount
                                                        }
                                                        updateFilter={
                                                            updateFilter
                                                        }
                                                        clearFilters={
                                                            clearFilters
                                                        }
                                                        idPrefix="mobile"
                                                    />
                                                </div>
                                                <div className="border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                                    <SheetClose
                                                        render={
                                                            <Button className="h-11 w-full rounded-xl font-semibold">
                                                                Show results
                                                            </Button>
                                                        }
                                                    />
                                                </div>
                                            </SheetContent>
                                        </SheetPortal>
                                    </Sheet>

                                    <select
                                        value={sort}
                                        onChange={(event) =>
                                            updateFilter(
                                                "sort",
                                                event.target.value,
                                            )
                                        }
                                        aria-label="Sort listings"
                                        className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
                                    >
                                        <option value="newest">Newest</option>
                                        <option value="popularity">
                                            Most popular
                                        </option>
                                        <option value="priceAsc">
                                            Price: low to high
                                        </option>
                                        <option value="priceDesc">
                                            Price: high to low
                                        </option>
                                    </select>
                                </div>
                            </div>

                            {/* Removable active filter chips */}
                            {activeChips.length > 0 && (
                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    {activeChips.map((chip) => (
                                        <button
                                            key={chip.key}
                                            type="button"
                                            onClick={chip.onRemove}
                                            aria-label={`Remove filter ${chip.label}`}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium capitalize text-primary transition-colors hover:bg-primary/10"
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
                                        onClick={clearFilters}
                                        className="cursor-pointer px-2 text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                                    >
                                        Clear all
                                    </button>
                                </div>
                            )}

                            {/* Listings grid */}
                            {listingsQuery.isLoading ? (
                                <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
                                    {Array.from({ length: 6 }).map((_, index) => (
                                        <ListingCardSkeleton key={index} />
                                    ))}
                                </div>
                            ) : listingsQuery.isError ? (
                                <Reveal>
                                    <div
                                        role="alert"
                                        className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-sm text-destructive"
                                    >
                                        Could not load listings right now.
                                        Please try again in a moment.
                                    </div>
                                </Reveal>
                            ) : data?.listings.length ? (
                                <>
                                    <StaggerContainer
                                        key={listingsParams.toString()}
                                        staggerDelay={0.045}
                                        className={cn(
                                            "mt-6 grid grid-cols-2 gap-3 transition-opacity duration-200 sm:gap-5 xl:grid-cols-3",
                                            listingsQuery.isFetching &&
                                                "opacity-75",
                                        )}
                                    >
                                        {data.listings.map((listing) => (
                                            <StaggerItem
                                                key={listing._id}
                                                whileHover={{ y: -4 }}
                                                transition={{
                                                    type: "spring",
                                                    stiffness: 350,
                                                    damping: 25,
                                                }}
                                            >
                                                <ListingCard
                                                    listing={listing}
                                                />
                                            </StaggerItem>
                                        ))}
                                    </StaggerContainer>

                                    {data.totalPages > 1 && (
                                        <nav
                                            aria-label="Pagination"
                                            className="mt-10 flex items-center justify-center gap-3"
                                        >
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-9 rounded-full px-4"
                                                disabled={page <= 1}
                                                onClick={() =>
                                                    goToPage(page - 1)
                                                }
                                            >
                                                <ChevronLeft
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                                Previous
                                            </Button>
                                            <span className="rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-foreground tabular-nums">
                                                Page {page} of {data.totalPages}
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-9 rounded-full px-4"
                                                disabled={
                                                    page >= data.totalPages
                                                }
                                                onClick={() =>
                                                    goToPage(page + 1)
                                                }
                                            >
                                                Next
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
                                    <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
                                        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                                            <Search
                                                aria-hidden="true"
                                                className="size-6"
                                            />
                                        </span>
                                        <h2 className="mt-5 font-display text-xl font-bold">
                                            No matching listings found
                                        </h2>
                                        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                                            Try removing a filter, checking your
                                            spelling, or broadening your price
                                            range.
                                        </p>
                                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                            {activeChips.length > 0 && (
                                                <Button
                                                    variant="outline"
                                                    className="rounded-xl"
                                                    onClick={clearFilters}
                                                >
                                                    <RotateCcw
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                    Clear filters
                                                </Button>
                                            )}
                                            <Button
                                                nativeButton={false}
                                                className="rounded-xl"
                                                render={<Link href="/register" />}
                                            >
                                                <Store aria-hidden="true" />
                                                Sell an item
                                            </Button>
                                        </div>
                                    </div>
                                </Reveal>
                            )}
                        </div>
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
