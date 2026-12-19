"use client";

import Link from "next/link";
import { DollarSign, Package, ShoppingBag, Truck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function SellerDashboardPage() {
    const { user } = useAuth();
    const tiles = [
        { label: "My Listings", href: "/dashboard/seller/listings", icon: Package },
        { label: "Create Listing", href: "/dashboard/seller/listings/create", icon: ShoppingBag },
        { label: "My Sales", href: "/dashboard/seller/sales", icon: DollarSign },
        { label: "My Purchases", href: "/dashboard/seller/purchases", icon: Truck },
    ];

    return (
        <main className="space-y-6 p-6">
            <div>
                <p className="text-sm text-muted-foreground">Approved seller dashboard</p>
                <h1 className="font-display text-3xl font-bold">
                    {user?.businessName || user?.name || "Seller"}
                </h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                        <Link key={tile.href} href={tile.href} className="rounded-xl border border-border bg-card p-5 transition hover:border-brand/30 hover:shadow-md">
                            <Icon className="size-5 text-brand" />
                            <h2 className="mt-3 font-display font-bold">{tile.label}</h2>
                        </Link>
                    );
                })}
            </div>
        </main>
    );
}
