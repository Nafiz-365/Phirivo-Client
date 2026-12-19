"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { fetchCategories, type ApiCategory } from "@/lib/server-api";
import { Skeleton } from "@/components/ui/skeleton";

export default function CategoriesPage() {
    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    return (
        <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-glow">
                Find your category
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                Categories
            </h1>

            {categoriesQuery.isLoading ? (
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <Skeleton key={index} className="h-48 w-full" />
                    ))}
                </div>
            ) : categoriesQuery.isError ? (
                <div className="mt-8 rounded-xl border border-destructive/20 p-6 text-destructive">
                    Categories could not be loaded.
                </div>
            ) : (
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {categoriesQuery.data?.map((category: ApiCategory) => (
                        <Link
                            key={category._id}
                            href={`/browse?categoryId=${category._id}`}
                            className="group overflow-hidden rounded-xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg"
                        >
                            {category.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={category.image}
                                    alt={category.name}
                                    className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                                />
                            ) : (
                                <div className="aspect-[16/10] bg-muted" />
                            )}
                            <div className="p-4">
                                <h2 className="font-display text-lg font-bold">
                                    {category.name}
                                </h2>
                                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                    {category.description}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </main>
    );
}
