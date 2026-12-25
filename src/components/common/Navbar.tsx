"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    Search,
    Settings,
    ShoppingBag,
    Store,
    X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { roleRedirectPath } from "@/lib/auth-utils";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuLink,
    DropdownMenuPortal,
    DropdownMenuPositioner,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetPortal,
    SheetTrigger,
} from "@/components/ui/sheet";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { PhirivoMark } from "./PhirivoMark";

const navLinks = [
    { label: "Browse", href: "/browse" },
    { label: "Categories", href: "/categories" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
];

function NavbarSearchForm({
    search,
    setSearch,
    submitSearch,
    compact = false,
}: {
    search: string;
    setSearch: (value: string) => void;
    submitSearch: (event: FormEvent<HTMLFormElement>) => void;
    compact?: boolean;
}) {
    return (
        <form
            onSubmit={submitSearch}
            className={cn(
                "relative flex items-center gap-1.5 rounded-full border border-border bg-muted/60 pl-3 pr-1 transition-colors focus-within:border-primary/40 focus-within:bg-card",
                compact
                    ? "mt-5 h-10 w-full"
                    : "ml-auto hidden h-9 w-full max-w-52 lg:flex xl:max-w-64",
            )}
            role="search"
        >
            <Search
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
            />
            <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search listings..."
                aria-label="Search listings"
                autoComplete="off"
                className="h-8 min-w-0 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
            />
            {search.trim().length > 0 && (
                <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <X aria-hidden="true" className="size-3.5" />
                </button>
            )}
            <Button
                type="submit"
                size="sm"
                className="h-7 shrink-0 rounded-full px-3 text-xs"
            >
                Go
            </Button>
        </form>
    );
}

export function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const [search, setSearch] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);
    const hideNavbarSearch =
        pathname === "/browse" || pathname === "/categories";

    const dashboardHref = user ? roleRedirectPath(user) : "/dashboard";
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
        <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
                <Link
                    href="/"
                    className="flex shrink-0 items-center gap-2.5"
                    aria-label="Phirivo home"
                >
                    <PhirivoMark className="size-9" />
                    <span className="hidden font-display text-xl font-semibold tracking-tight text-primary sm:inline">
                        Phirivo
                    </span>
                </Link>

                <nav
                    className="ml-2 hidden items-center gap-1 lg:flex"
                    aria-label="Primary navigation"
                >
                    {navLinks.map((link) => {
                        const isActive =
                            pathname === link.href ||
                            pathname.startsWith(`${link.href}/`);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={isActive ? "page" : undefined}
                                className={cn(
                                    "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                                    isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                )}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>

                {!hideNavbarSearch && (
                    <NavbarSearchForm
                        search={search}
                        setSearch={setSearch}
                        submitSearch={submitSearch}
                    />
                )}

                <div
                    className={cn(
                        "hidden shrink-0 items-center gap-2 lg:flex",
                        hideNavbarSearch && "ml-auto",
                    )}
                >
                    {isLoading ? (
                        <div className="size-9 animate-pulse rounded-full bg-muted" />
                    ) : isAuthenticated && user ? (
                        <>
                            <NotificationBell />
                            <Button
                                nativeButton={false}
                                variant="outline"
                                size="sm"
                                className="rounded-full"
                                render={
                                    <Link
                                        href={
                                            user.role === "seller" &&
                                            user.sellerStatus === "approved"
                                                ? "/dashboard/seller/listings/create"
                                                : "/dashboard/user/become-seller"
                                        }
                                    />
                                }
                            >
                                <Store aria-hidden="true" className="size-3.5" />
                                Sell
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <button
                                            type="button"
                                            className="cursor-pointer rounded-full border border-border bg-transparent p-0 transition hover:border-primary/40"
                                            aria-label="Open account menu"
                                        >
                                            <Avatar>
                                                {user.image ? (
                                                    <AvatarImage
                                                        src={user.image}
                                                        alt=""
                                                    />
                                                ) : (
                                                    <AvatarFallback>
                                                        {initials}
                                                    </AvatarFallback>
                                                )}
                                            </Avatar>
                                        </button>
                                    }
                                />
                                <DropdownMenuPortal>
                                    <DropdownMenuPositioner
                                        align="end"
                                        sideOffset={8}
                                    >
                                        <DropdownMenuContent>
                                            <DropdownMenuLabel>
                                                <p className="truncate text-sm font-semibold">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </DropdownMenuLabel>

                                            <DropdownMenuLink
                                                href={dashboardHref}
                                            >
                                                <LayoutDashboard className="size-4" />
                                                Dashboard
                                            </DropdownMenuLink>

                                            {user.role === "seller" &&
                                                user.sellerStatus ===
                                                    "approved" && (
                                                    <DropdownMenuLink href="/dashboard/seller/listings">
                                                        <Package className="size-4" />
                                                        My Listings
                                                    </DropdownMenuLink>
                                                )}

                                            <DropdownMenuLink href="/dashboard/user/orders">
                                                <ShoppingBag className="size-4" />
                                                My Orders
                                            </DropdownMenuLink>

                                            <DropdownMenuLink href="/dashboard/user/profile">
                                                <Settings className="size-4" />
                                                Profile Settings
                                            </DropdownMenuLink>

                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={handleLogout}
                                                className="text-destructive data-highlighted:bg-destructive/10"
                                            >
                                                <LogOut className="size-4" />
                                                Logout
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenuPositioner>
                                </DropdownMenuPortal>
                            </DropdownMenu>
                        </>
                    ) : (
                        <>
                            <Button
                                nativeButton={false}
                                variant="ghost"
                                size="sm"
                                className="rounded-full"
                                render={<Link href="/login" />}
                            >
                                Login
                            </Button>
                            <Button
                                nativeButton={false}
                                size="sm"
                                className="rounded-full bg-primary px-4 text-primary-foreground hover:bg-primary/90"
                                render={<Link href="/register" />}
                            >
                                Start selling
                            </Button>
                        </>
                    )}
                </div>

                {/* Mobile & tablet controls */}
                <div className="ml-auto flex items-center gap-2 lg:hidden">
                    {isAuthenticated && user ? (
                        <>
                            <NotificationBell />
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                render={
                                    <button
                                        type="button"
                                        className="cursor-pointer rounded-full border border-border bg-transparent p-0 transition hover:border-primary/40"
                                        aria-label="Open account menu"
                                    >
                                        <Avatar className="size-9">
                                            {user.image ? (
                                                <AvatarImage
                                                    src={user.image}
                                                    alt=""
                                                />
                                            ) : (
                                                <AvatarFallback>
                                                    {initials}
                                                </AvatarFallback>
                                            )}
                                        </Avatar>
                                    </button>
                                }
                            />
                            <DropdownMenuPortal>
                                <DropdownMenuPositioner
                                    align="end"
                                    sideOffset={8}
                                >
                                    <DropdownMenuContent>
                                        <DropdownMenuLabel>
                                            <p className="truncate text-sm font-semibold">
                                                {user.name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {user.email}
                                            </p>
                                        </DropdownMenuLabel>
                                        <DropdownMenuLink href={dashboardHref}>
                                            <LayoutDashboard className="size-4" />
                                            Dashboard
                                        </DropdownMenuLink>
                                        {user.role === "seller" &&
                                            user.sellerStatus ===
                                                "approved" && (
                                                <DropdownMenuLink href="/dashboard/seller/listings">
                                                    <Package className="size-4" />
                                                    My Listings
                                                </DropdownMenuLink>
                                            )}
                                        <DropdownMenuLink href="/dashboard/user/orders">
                                            <ShoppingBag className="size-4" />
                                            My Orders
                                        </DropdownMenuLink>
                                        <DropdownMenuLink href="/dashboard/user/profile">
                                            <Settings className="size-4" />
                                            Profile Settings
                                        </DropdownMenuLink>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleLogout}
                                            className="text-destructive data-highlighted:bg-destructive/10"
                                        >
                                            <LogOut className="size-4" />
                                            Logout
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenuPositioner>
                            </DropdownMenuPortal>
                            </DropdownMenu>
                        </>
                    ) : null}

                    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                        <SheetTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Open navigation menu"
                                >
                                    <Menu />
                                </Button>
                            }
                        />
                        <SheetPortal>
                            <SheetBackdrop />
                            <SheetContent>
                                <div className="flex items-center justify-between">
                                    <Link
                                        href="/"
                                        className="flex items-center gap-2"
                                        onClick={() => setMobileOpen(false)}
                                    >
                                        <PhirivoMark className="size-9" />
                                        <span className="font-display text-xl font-semibold text-primary">
                                            Phirivo
                                        </span>
                                    </Link>
                                    <SheetClose
                                        render={
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Close navigation menu"
                                            >
                                                <X />
                                            </Button>
                                        }
                                    />
                                </div>

                                {!hideNavbarSearch && (
                                    <NavbarSearchForm
                                        search={search}
                                        setSearch={setSearch}
                                        submitSearch={submitSearch}
                                        compact
                                    />
                                )}

                                <nav
                                    className="mt-5 flex flex-col"
                                    aria-label="Mobile navigation"
                                >
                                    {navLinks.map((link) => {
                                        const isActive =
                                            pathname === link.href ||
                                            pathname.startsWith(
                                                `${link.href}/`,
                                            );
                                        return (
                                            <Link
                                                key={link.href}
                                                href={link.href}
                                                aria-current={
                                                    isActive
                                                        ? "page"
                                                        : undefined
                                                }
                                                onClick={() =>
                                                    setMobileOpen(false)
                                                }
                                                className={cn(
                                                    "border-b border-border py-3 text-sm font-semibold transition-colors",
                                                    isActive
                                                        ? "text-primary"
                                                        : "text-foreground hover:text-primary",
                                                )}
                                            >
                                                {link.label}
                                            </Link>
                                        );
                                    })}
                                </nav>

                                <div className="mt-5 space-y-2">
                                    {!isLoading &&
                                        (!isAuthenticated || !user) && (
                                            <div className="grid grid-cols-2 gap-2">
                                                <Link
                                                    href="/login"
                                                    onClick={() =>
                                                        setMobileOpen(false)
                                                    }
                                                    className="flex h-10 items-center justify-center rounded-full border border-border text-sm font-semibold"
                                                >
                                                    Login
                                                </Link>
                                                <Link
                                                    href="/register"
                                                    onClick={() =>
                                                        setMobileOpen(false)
                                                    }
                                                    className="flex h-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                                                >
                                                    Register
                                                </Link>
                                            </div>
                                        )}
                                </div>
                            </SheetContent>
                        </SheetPortal>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}
