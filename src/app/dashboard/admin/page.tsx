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
        listings: CountRow[];
        orders: CountRow[];
        reviews: number;
        applications: CountRow[];
        totalRevenue: number;
        trends: Array<{ _id: string; orders: number; revenue: number }>;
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
    const cards = stats
        ? [
              ["Users", countRows(stats.users, "user")],
              ["Sellers", countRows(stats.users, "seller")],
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
            ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {cards.map(([label, value]) => (
                        <div key={label as string} className="rounded-xl border border-border bg-card p-5">
                            <p className="text-sm text-muted-foreground">{label as string}</p>
                            <p className="mt-2 font-display text-2xl font-bold">{value as string | number}</p>
                        </div>
                    ))}
                </div>
            )}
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
