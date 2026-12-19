"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    Search,
    Settings,
    ShoppingBag,
    X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { roleRedirectPath } from "@/lib/auth-utils";
import { PhirivoMark } from "./PhirivoMark";

const navLinks = [
    { label: "Home", href: "/" },
    { label: "Browse Listings", href: "/browse" },
    { label: "Categories", href: "/categories" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
];

export function Navbar() {
    const router = useRouter();
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const [search, setSearch] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);

    const dashboardHref = user ? roleRedirectPath(user) : "/dashboard";
    const profileHref =
        user?.role === "seller"
            ? "/dashboard/seller/profile"
            : user?.role === "admin"
              ? "/dashboard/admin"
              : "/dashboard/user/profile";
    const ordersHref =
        user?.role === "seller"
            ? "/dashboard/seller/purchases"
            : "/dashboard/user/orders";
    const initials =
        user?.name
            ?.split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() ?? "P";

    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const query = search.trim();
        setMobileOpen(false);
        router.push(query ? `/browse?q=${encodeURIComponent(query)}` : "/browse");
    }

    async function handleLogout() {
        await logout();
    }

    return (
        <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
                <Link
                    href="/"
                    className="flex shrink-0 items-center gap-2"
                    aria-label="Phirivo home"
                >
                    <PhirivoMark className="size-9" />
                    <span className="hidden font-display text-xl font-bold tracking-tight text-brand sm:inline">
                        Phirivo
                    </span>
                </Link>

                <nav
                    className="hidden items-center gap-5 lg:flex"
                    aria-label="Primary navigation"
                >
                    {navLinks.slice(0, 5).map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <form
                    onSubmit={submitSearch}
                    className="ml-auto hidden w-full max-w-56 items-center gap-2 rounded-lg border border-border bg-white px-3 md:flex lg:max-w-64"
                    role="search"
                >
                    <Search className="size-4 shrink-0 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search listings"
                        aria-label="Search listings"
                        className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                </form>

                <div className="hidden items-center gap-2 md:flex">
                    {isLoading ? (
                        <div className="size-9 animate-pulse rounded-full bg-muted" />
                    ) : isAuthenticated && user ? (
                        <MenuPrimitive.Root>
                            <MenuPrimitive.Trigger
                                className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-sm font-bold text-brand outline-none transition hover:border-brand/40"
                                aria-label="Open account menu"
                            >
                                {user.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={user.image}
                                        alt=""
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    initials
                                )}
                            </MenuPrimitive.Trigger>
                            <MenuPrimitive.Portal>
                                <MenuPrimitive.Positioner
                                    align="end"
                                    sideOffset={8}
                                >
                                    <MenuPrimitive.Popup className="z-[70] min-w-56 rounded-xl border border-border bg-white p-1.5 shadow-xl">
                                        <div className="border-b border-border px-3 py-2.5">
                                            <p className="truncate text-sm font-semibold">
                                                {user.name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {user.email}
                                            </p>
                                        </div>

                                        <MenuPrimitive.LinkItem
                                            href={dashboardHref}
                                            className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
                                        >
                                            <LayoutDashboard className="size-4" />
                                            Dashboard
                                        </MenuPrimitive.LinkItem>

                                        {user.role === "seller" && (
                                            <MenuPrimitive.LinkItem
                                                href="/dashboard/seller/listings"
                                                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
                                            >
                                                <Package className="size-4" />
                                                My Listings
                                            </MenuPrimitive.LinkItem>
                                        )}

                                        {user.role !== "admin" && (
                                            <MenuPrimitive.LinkItem
                                                href={ordersHref}
                                                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
                                            >
                                                <ShoppingBag className="size-4" />
                                                My Orders
                                            </MenuPrimitive.LinkItem>
                                        )}

                                        <MenuPrimitive.LinkItem
                                            href={profileHref}
                                            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted"
                                        >
                                            <Settings className="size-4" />
                                            Profile Settings
                                        </MenuPrimitive.LinkItem>

                                        <div className="my-1 h-px bg-border" />
                                        <MenuPrimitive.Item
                                            onClick={handleLogout}
                                            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-destructive outline-none data-highlighted:bg-destructive/10"
                                        >
                                            <LogOut className="size-4" />
                                            Logout
                                        </MenuPrimitive.Item>
                                    </MenuPrimitive.Popup>
                                </MenuPrimitive.Positioner>
                            </MenuPrimitive.Portal>
                        </MenuPrimitive.Root>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-brand transition hover:bg-muted"
                            >
                                Login
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground transition hover:bg-brand/90"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>

                <DialogPrimitive.Root
                    open={mobileOpen}
                    onOpenChange={setMobileOpen}
                >
                    <DialogPrimitive.Trigger
                        className="ml-auto flex size-9 items-center justify-center rounded-lg border border-border md:hidden"
                        aria-label="Open navigation menu"
                    >
                        <Menu className="size-5" />
                    </DialogPrimitive.Trigger>
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-[80] bg-black/30" />
                        <DialogPrimitive.Popup className="fixed right-0 top-0 z-[90] h-full w-[min(88vw,22rem)] bg-background p-5 shadow-2xl">
                            <div className="flex items-center justify-between">
                                <Link
                                    href="/"
                                    className="flex items-center gap-2"
                                    onClick={() => setMobileOpen(false)}
                                >
                                    <PhirivoMark className="size-9" />
                                    <span className="font-display text-xl font-bold text-brand">
                                        Phirivo
                                    </span>
                                </Link>
                                <DialogPrimitive.Close
                                    className="flex size-9 items-center justify-center rounded-lg hover:bg-muted"
                                    aria-label="Close navigation menu"
                                >
                                    <X className="size-5" />
                                </DialogPrimitive.Close>
                            </div>

                            <form
                                onSubmit={submitSearch}
                                className="mt-5 flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3"
                                role="search"
                            >
                                <Search className="size-4 text-muted-foreground" />
                                <input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search listings"
                                    aria-label="Search listings"
                                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                                />
                            </form>

                            <nav className="mt-5 flex flex-col" aria-label="Mobile navigation">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => setMobileOpen(false)}
                                        className="border-b border-border py-3 text-sm font-semibold"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>

                            <div className="mt-5 space-y-2">
                                {!isLoading &&
                                    (isAuthenticated && user ? (
                                        <>
                                            <Link
                                                href={dashboardHref}
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex h-10 items-center gap-2 rounded-lg bg-brand px-3 text-sm font-semibold text-brand-foreground"
                                            >
                                                <LayoutDashboard className="size-4" />
                                                Dashboard
                                            </Link>
                                            {user.role === "seller" && (
                                                <Link
                                                    href="/dashboard/seller/listings"
                                                    onClick={() =>
                                                        setMobileOpen(false)
                                                    }
                                                    className="flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold"
                                                >
                                                    <Package className="size-4" />
                                                    My Listings
                                                </Link>
                                            )}
                                            {user.role !== "admin" && (
                                                <Link
                                                    href={ordersHref}
                                                    onClick={() =>
                                                        setMobileOpen(false)
                                                    }
                                                    className="flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold"
                                                >
                                                    <ShoppingBag className="size-4" />
                                                    My Orders
                                                </Link>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-destructive"
                                            >
                                                <LogOut className="size-4" />
                                                Logout
                                            </button>
                                        </>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2">
                                            <Link
                                                href="/login"
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex h-10 items-center justify-center rounded-lg border border-border text-sm font-semibold"
                                            >
                                                Login
                                            </Link>
                                            <Link
                                                href="/register"
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className="flex h-10 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-brand-foreground"
                                            >
                                                Register
                                            </Link>
                                        </div>
                                    ))}
                            </div>
                        </DialogPrimitive.Popup>
                    </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
            </div>
        </header>
    );
}
