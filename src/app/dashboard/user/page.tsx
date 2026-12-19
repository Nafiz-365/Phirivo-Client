"use client";

import Link from "next/link";
import { Heart, Package, Star, ShoppingBag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function UserDashboardPage() {
    const { user } = useAuth();
    const tiles = [
        { label: "My Orders", description: "Track purchases and payments", href: "/dashboard/user/orders", icon: Package },
        { label: "Wishlist", description: "Saved listings", href: "/dashboard/user/wishlist", icon: Heart },
        { label: "My Reviews", description: "Your seller reviews", href: "/dashboard/user/reviews", icon: Star },
        { label: "Become a Seller", description: "Apply for seller access", href: "/dashboard/user/become-seller", icon: ShoppingBag },
    ];

    return (
        <main className="space-y-6 p-6">
            <div>
                <p className="text-sm text-muted-foreground">Buyer dashboard</p>
                <h1 className="font-display text-3xl font-bold">Welcome, {user?.name || "buyer"}</h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                        <Link key={tile.href} href={tile.href} className="rounded-xl border border-border bg-card p-5 transition hover:border-brand/30 hover:shadow-md">
                            <Icon className="size-5 text-brand" />
                            <h2 className="mt-3 font-display font-bold">{tile.label}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{tile.description}</p>
                        </Link>
                    );
                })}
            </div>
        </main>
    );
}
