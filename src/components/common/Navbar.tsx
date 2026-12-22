"use client";

import { useDeferredValue, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { PhirivoMark } from "./PhirivoMark";

const navLinks = [
    { label: "Browse listings", href: "/browse" },
    { label: "Categories", href: "/categories" },
    { label: "About us", href: "/about" },
    { label: "Contact", href: "/contact" },
];

function SearchSuggestions({
    search,
    setSearch,
    submitSearch,
    compact = false,
    onSuggestion,
}: {
    search: string;
    setSearch: (value: string) => void;
    submitSearch: (event: FormEvent<HTMLFormElement>) => void;
    compact?: boolean;
    onSuggestion?: () => void;
}) {
    const deferredSearch = useDeferredValue(search);
    const query = deferredSearch.trim();

    return (
        <form
            onSubmit={submitSearch}
            className={
                compact
                    ? "relative mt-5 flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3"
                    : "relative ml-auto hidden w-full max-w-52 items-center gap-2 rounded-lg border border-border bg-card px-3 xl:flex xl:max-w-60"
            }
            role="search"
        >
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search listings"
                aria-label="Search listings"
                role="combobox"
                aria-expanded={query.length >= 2}
                aria-autocomplete="list"
                className="h-9 min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                autoComplete="off"
            />

            {query.length >= 2 && (
                <div
                    role="listbox"
                    className="absolute left-0 right-0 top-[calc(100%+8px)] z-65 overflow-hidden rounded-xl border border-border bg-card shadow-xl"
                >
                    <div className="px-3 py-3 text-sm text-muted-foreground">
                        No suggestions yet
                    </div>
                    <Link
                        href={`/browse?q=${encodeURIComponent(query)}`}
                        onClick={onSuggestion}
                        className="block border-t border-border px-3 py-2.5 text-sm font-semibold text-primary hover:bg-muted"
                    >
                        View all results
                    </Link>
                </div>
            )}
        </form>
    );
}

export function Navbar() {
    const router = useRouter();
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const [search, setSearch] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);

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
        <header className="sticky top-0 z-50 border-b border-border bg-background">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
                <Link
                    href="/"
                    className="flex shrink-0 items-center gap-2"
                    aria-label="Phirivo home"
                >
                    <PhirivoMark className="size-9" />
                    <span className="hidden font-display text-xl font-medium text-primary sm:inline">
                        Phirivo
                    </span>
                </Link>

                <nav
                    className="hidden items-center gap-3 xl:flex"
                    aria-label="Primary navigation"
                >
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="whitespace-nowrap text-xs font-medium text-muted-foreground transition-colors hover:text-primary xl:text-sm"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <SearchSuggestions
                    search={search}
                    setSearch={setSearch}
                    submitSearch={submitSearch}
                />

                <div className="hidden items-center gap-2 xl:flex">
                    {isLoading ? (
                        <div className="size-9 animate-pulse rounded-full bg-muted" />
                    ) : isAuthenticated && user ? (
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
                                                <AvatarImage src={user.image} alt="" />
                                            ) : (
                                                <AvatarFallback>{initials}</AvatarFallback>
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

                                        {user.role === "seller" && user.sellerStatus === "approved" && (
                                            <DropdownMenuLink
                                                href="/dashboard/seller/listings"
                                            >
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
                    ) : (
                        <>
                            <Button
                                nativeButton={false}
                                variant="ghost"
                                render={<Link href="/login" />}
                            >
                                Login
                            </Button>
                            <Button
                                nativeButton={false}
                                className="bg-primary text-primary-foreground hover:bg-primary/90"
                                render={<Link href="/register" />}
                            >
                                Register
                            </Button>
                        </>
                    )}
                </div>

                <div className="ml-auto flex items-center xl:hidden">
                    {isAuthenticated && user ? (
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
                                        <DropdownMenuLink
                                            href={dashboardHref}
                                        >
                                            <LayoutDashboard className="size-4" />
                                            Dashboard
                                        </DropdownMenuLink>
                                        {user.role === "seller" &&
                                            user.sellerStatus === "approved" && (
                                                <DropdownMenuLink
                                                    href="/dashboard/seller/listings"
                                                >
                                                    <Package className="size-4" />
                                                    My Listings
                                                </DropdownMenuLink>
                                            )}
                                        <DropdownMenuLink
                                            href="/dashboard/user/orders"
                                        >
                                            <ShoppingBag className="size-4" />
                                            My Orders
                                        </DropdownMenuLink>
                                        <DropdownMenuLink
                                            href="/dashboard/user/profile"
                                        >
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
                    ) : null}
                </div>

                <Sheet
                    open={mobileOpen}
                    onOpenChange={setMobileOpen}
                >
                    <SheetTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon"
                                className="ml-2 xl:hidden"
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
                                    <span className="font-display text-xl font-medium text-primary">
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

                            <SearchSuggestions
                                search={search}
                                setSearch={setSearch}
                                submitSearch={submitSearch}
                                compact
                                onSuggestion={() => setMobileOpen(false)}
                            />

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
                                    (!isAuthenticated || !user) &&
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
                                                className="flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
                                            >
                                                Register
                                            </Link>
                                        </div>
                                    }
                            </div>
                        </SheetContent>
                    </SheetPortal>
                </Sheet>
            </div>
        </header>
    );
}
