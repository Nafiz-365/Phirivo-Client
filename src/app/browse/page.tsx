"use client";

import { Suspense, useDeferredValue, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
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
import { fetchListings, type ListingListResponse } from "@/lib/listings";
import { fetchCategories, type ApiCategory } from "@/lib/server-api";

function FilterPanel({
    categories,
    categoryId,
    condition,
    location,
    minPrice,
    maxPrice,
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
    updateFilter: (name: string, value: string) => void;
    clearFilters: () => void;
    idPrefix: string;
}) {
    return (
        <div className="space-y-4">
            <div className="space-y-1.5">
                <label
                    className="text-xs font-semibold"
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
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                    <option value="">All categories</option>
                    {categories?.map((category) => (
                        <option key={category._id} value={category._id}>
                            {category.name}
                        </option>
                    ))}
                </select>
            </div>
            <div className="space-y-1.5">
                <label
                    className="text-xs font-semibold"
                    htmlFor={`${idPrefix}-condition`}
                >
                    Condition
                </label>
                <select
                    id={`${idPrefix}-condition`}
                    value={condition}
                    onChange={(event) =>
                        updateFilter("condition", event.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                    <option value="">Any condition</option>
                    <option value="new">New</option>
                    <option value="like-new">Like new</option>
                    <option value="used">Used</option>
                    <option value="refurbished">Refurbished</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                    <label
                        className="text-xs font-semibold"
                        htmlFor={`${idPrefix}-min-price`}
                    >
                        Min price
                    </label>
                    <Input
                        id={`${idPrefix}-min-price`}
                        type="number"
                        min="0"
                        value={minPrice}
                        onChange={(event) =>
                            updateFilter("minPrice", event.target.value)
                        }
                    />
                </div>
                <div className="space-y-1.5">
                    <label
                        className="text-xs font-semibold"
                        htmlFor={`${idPrefix}-max-price`}
                    >
                        Max price
                    </label>
                    <Input
                        id={`${idPrefix}-max-price`}
                        type="number"
                        min="0"
                        value={maxPrice}
                        onChange={(event) =>
                            updateFilter("maxPrice", event.target.value)
                        }
                    />
                </div>
            </div>
            <div className="space-y-1.5">
                <label
                    className="text-xs font-semibold"
                    htmlFor={`${idPrefix}-location`}
                >
                    Location
                </label>
                <Input
                    id={`${idPrefix}-location`}
                    value={location}
                    onChange={(event) =>
                        updateFilter("location", event.target.value)
                    }
                    placeholder="Dhaka"
                />
            </div>
            <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={clearFilters}
            >
                Clear filters
            </Button>
        </div>
    );
}

function BrowseContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [search, setSearch] = useState(
        searchParams.get("q") || "",
    );
    const deferredSearch = useDeferredValue(search);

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
    if (deferredSearch) listingsParams.set("q", deferredSearch);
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
        if (value) next.set(name, value);
        else next.delete(name);
        next.set("page", "1");
        router.replace(`/browse?${next.toString()}`);
    }

    function submitSearch(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        updateFilter("q", search.trim());
    }

    function goToPage(nextPage: number) {
        const next = new URLSearchParams(searchParams.toString());
        next.set("page", String(nextPage));
        router.push(`/browse?${next.toString()}`);
    }

    const data = listingsQuery.data as ListingListResponse | undefined;
    const categories =
        categoriesQuery.data as ApiCategory[] | undefined;
    const activeFilterCount = [
        categoryId,
        condition,
        location,
        minPrice,
        maxPrice,
    ].filter(Boolean).length;

    function clearFilters() {
        router.push("/browse");
    }

    return (
        <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm font-medium tracking-normal text-primary">
                        Community marketplace
                    </p>
                    <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                        Browse Listings
                    </h1>
                </div>
                <p className="text-sm text-muted-foreground">
                    {data ? `${data.total} item${data.total === 1 ? "" : "s"} found` : "Searching..."}
                </p>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
                <aside className="hidden h-fit rounded-xl border border-border bg-card p-4 lg:block">
                    <div className="flex items-center gap-2 font-display font-medium">
                        <SlidersHorizontal className="size-4" />
                        Filters
                    </div>
                    <div className="mt-5">
                        <FilterPanel
                            categories={categories}
                            categoryId={categoryId}
                            condition={condition}
                            location={location}
                            minPrice={minPrice}
                            maxPrice={maxPrice}
                            updateFilter={updateFilter}
                            clearFilters={clearFilters}
                            idPrefix="desktop"
                        />
                    </div>
                </aside>

                <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <form onSubmit={submitSearch} className="flex flex-1 gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search title or description"
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit">Search</Button>
                        </form>
                        <div className="flex gap-2">
                            <Sheet>
                                <SheetTrigger
                                    render={
                                        <Button
                                            variant="outline"
                                            className="lg:hidden"
                                        >
                                            <SlidersHorizontal />
                                            Filters
                                            {activeFilterCount > 0 &&
                                                ` (${activeFilterCount})`}
                                        </Button>
                                    }
                                />
                                <SheetPortal>
                                    <SheetBackdrop />
                                    <SheetContent
                                        side="left"
                                        className="w-[min(92vw,22rem)] p-5"
                                    >
                                        <DialogPrimitive.Title className="sr-only">
                                            Listing filters
                                        </DialogPrimitive.Title>
                                        <div className="flex items-center justify-between">
                                            <p className="font-display font-semibold">
                                                Filters
                                            </p>
                                            <SheetClose
                                                render={
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label="Close filters"
                                                    >
                                                        <X />
                                                    </Button>
                                                }
                                            />
                                        </div>
                                        <div className="mt-5">
                                            <FilterPanel
                                                categories={categories}
                                                categoryId={categoryId}
                                                condition={condition}
                                                location={location}
                                                minPrice={minPrice}
                                                maxPrice={maxPrice}
                                                updateFilter={updateFilter}
                                                clearFilters={clearFilters}
                                                idPrefix="mobile"
                                            />
                                        </div>
                                    </SheetContent>
                                </SheetPortal>
                            </Sheet>
                            <select
                                value={sort}
                                onChange={(event) =>
                                    updateFilter("sort", event.target.value)
                                }
                                aria-label="Sort listings"
                                className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm sm:flex-none"
                            >
                                <option value="newest">Newest</option>
                                <option value="popularity">Most popular</option>
                                <option value="priceAsc">Price: low to high</option>
                                <option value="priceDesc">Price: high to low</option>
                            </select>
                        </div>
                    </div>

                    {listingsQuery.isLoading ? (
                        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <ListingCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : listingsQuery.isError ? (
                        <div className="mt-6 rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-sm text-destructive">
                            Could not load listings. Please try again.
                        </div>
                    ) : data?.listings.length ? (
                        <>
                            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                {data.listings.map((listing) => (
                                    <ListingCard key={listing._id} listing={listing} />
                                ))}
                            </div>
                            {data.totalPages > 1 && (
                                <div className="mt-8 flex items-center justify-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page <= 1}
                                        onClick={() => goToPage(page - 1)}
                                    >
                                        Previous
                                    </Button>
                                    <span className="px-2 text-sm text-muted-foreground">
                                        Page {page} of {data.totalPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page >= data.totalPages}
                                        onClick={() => goToPage(page + 1)}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="mt-6 rounded-xl border border-border bg-card p-10 text-center">
                            <h2 className="font-display text-xl font-semibold">No listings found</h2>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Try broadening your search or clearing the filters.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}

export default function BrowsePage() {
    return (
        <Suspense fallback={<div className="min-h-[70vh]" />}>
            <BrowseContent />
        </Suspense>
    );
}
