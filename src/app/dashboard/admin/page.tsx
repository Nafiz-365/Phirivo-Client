"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { bffGet } from "@/lib/server-api";
import { Skeleton } from "@/components/ui/skeleton";

interface CountRow {
    _id: string;
    count: number;
}

interface StatsResponse {
    stats: {
        users: CountRow[];
        totalSellers: number;
        listings: CountRow[];
        orders: CountRow[];
        reviews: number;
        applications: CountRow[];
        totalRevenue: number;
        trends: Array<{ _id: string; orders: number; revenue: number }>;
        listingTrends: Array<{ _id: string; listings: number }>;
        popularCategories: Array<{ _id: string | null; listings: number }>;
        applicationTrends: Array<{ _id: string; approved: number; rejected: number }>;
    };
}

function countRows(rows: CountRow[], key: string) {
    return rows.find((row) => row._id === key)?.count || 0;
}

export default function AdminDashboardPage() {
    const statsQuery = useQuery({
        queryKey: ["admin", "stats"],
        queryFn: () => bffGet<StatsResponse>("/admin/stats"),
    });
    const stats = statsQuery.data?.stats;
    const cards: Array<[string, number | string]> = stats
        ? [
              ["Users", countRows(stats.users, "user")],
              ["Sellers", stats.totalSellers],
              ["Listings", stats.listings.reduce((sum, row) => sum + row.count, 0)],
              ["Orders", stats.orders.reduce((sum, row) => sum + row.count, 0)],
              ["Revenue", `${stats.totalRevenue.toLocaleString("en-BD")} BDT`],
              ["Pending sellers", countRows(stats.applications, "pending")],
          ]
        : [];

    return (
        <main className="p-6">
            <p className="text-sm text-muted-foreground">Platform overview</p>
            <h1 className="font-display text-3xl font-bold">Admin Dashboard</h1>
            {statsQuery.isLoading ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-28 w-full" />
                    ))}
                </div>
            ) : statsQuery.isError ? (
                <div className="mt-6 rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                    Could not load platform statistics.
                </div>
            ) : stats ? (
                <>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {cards.map(([label, value]) => (
                            <div key={label} className="rounded-xl border border-border bg-card p-5">
                                <p className="text-sm text-muted-foreground">{label}</p>
                                <p className="mt-2 font-display text-2xl font-bold">{value}</p>
                            </div>
                        ))}
                    </div>
                    <section className="mt-8 grid gap-4 lg:grid-cols-2">
                        <article className="rounded-xl border border-border bg-card p-5">
                            <h2 className="font-display text-lg font-bold">Monthly order trends</h2>
                            {stats.trends.length ? (
                                <div className="mt-5 space-y-3">
                                    {stats.trends.slice(-6).map((row) => {
                                        const maxOrders = Math.max(
                                            1,
                                            ...stats.trends.map((item) => item.orders),
                                        );
                                        return (
                                            <div key={row._id} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-3 text-xs">
                                                <span className="text-muted-foreground">{row._id}</span>
                                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-brand"
                                                        style={{ width: `${(row.orders / maxOrders) * 100}%` }}
                                                    />
                                                </div>
                                                <span className="text-right">{row.orders}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-muted-foreground">No order trend data yet.</p>
                            )}
                        </article>
                        <article className="rounded-xl border border-border bg-card p-5">
                            <h2 className="font-display text-lg font-bold">Monthly listing trends</h2>
                            {stats.listingTrends.length ? (
                                <div className="mt-5 space-y-3">
                                    {stats.listingTrends.slice(-6).map((row) => {
                                        const maxListings = Math.max(
                                            1,
                                            ...stats.listingTrends.map((item) => item.listings),
                                        );
                                        return (
                                            <div key={row._id} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-3 text-xs">
                                                <span className="text-muted-foreground">{row._id}</span>
                                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-accent"
                                                        style={{ width: `${(row.listings / maxListings) * 100}%` }}
                                                    />
                                                </div>
                                                <span className="text-right">{row.listings}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-muted-foreground">No listing trend data yet.</p>
                            )}
                        </article>
                        <article className="rounded-xl border border-border bg-card p-5">
                            <h2 className="font-display text-lg font-bold">Listing status distribution</h2>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {stats.listings.map((row) => (
                                    <span key={row._id} className="rounded-full bg-muted px-3 py-1 text-xs capitalize">
                                        {row._id}: {row.count}
                                    </span>
                                ))}
                                {!stats.listings.length && (
                                    <p className="text-sm text-muted-foreground">No listings yet.</p>
                                )}
                            </div>
                            <h3 className="mt-6 font-display font-semibold">Popular categories</h3>
                            <div className="mt-3 space-y-2">
                                {stats.popularCategories.map((category) => (
                                    <div key={category._id ?? "uncategorized"} className="flex justify-between gap-3 text-sm">
                                        <span>{category._id ?? "Uncategorized"}</span>
                                        <span className="text-muted-foreground">{category.listings}</span>
                                    </div>
                                ))}
                                {!stats.popularCategories.length && (
                                    <p className="text-sm text-muted-foreground">No category data yet.</p>
                                )}
                            </div>
                        </article>
                        <article className="rounded-xl border border-border bg-card p-5">
                            <h2 className="font-display text-lg font-bold">Seller application decisions</h2>
                            {stats.applicationTrends.length ? (
                                <div className="mt-4 space-y-3">
                                    {stats.applicationTrends.slice(-6).map((row) => (
                                        <div key={row._id} className="flex flex-wrap justify-between gap-2 text-sm">
                                            <span className="text-muted-foreground">{row._id}</span>
                                            <span>Approved {row.approved} · Rejected {row.rejected}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-4 text-sm text-muted-foreground">No reviewed applications yet.</p>
                            )}
                            <p className="mt-5 text-xs text-muted-foreground">
                                Paid revenue trend: {stats.trends.slice(-1)[0]?.revenue.toLocaleString("en-BD") ?? "0"} BDT for the latest month shown.
                            </p>
                        </article>
                    </section>
                </>
            ) : null}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                    ["Users", "/dashboard/admin/users"],
                    ["Sellers", "/dashboard/admin/sellers"],
                    ["Listings", "/dashboard/admin/listings"],
                    ["Categories", "/dashboard/admin/categories"],
                    ["Orders", "/dashboard/admin/orders"],
                    ["Transactions", "/dashboard/admin/transactions"],
                    ["Reviews", "/dashboard/admin/reviews"],
                ].map(([label, href]) => (
                    <Link
                        key={href}
                        href={href}
                        className="rounded-xl border border-border bg-card p-5 font-display font-bold transition hover:border-brand/30 hover:shadow-sm"
                    >
                        {label}
                    </Link>
                ))}
            </div>
        </main>
    );
}
