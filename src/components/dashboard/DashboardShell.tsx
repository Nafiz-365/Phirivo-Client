"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    ArrowUpRight,
    Bell,
    ClipboardList,
    CreditCard,
    DollarSign,
    Heart,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    PanelLeft,
    ShieldCheck,
    ShoppingBag,
    Star,
    Store,
    Tag,
    Truck,
    UserRound,
    Users,
    MessageSquareText,
    X,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useAuth, type SessionUser } from "@/context/AuthContext";
import { roleRedirectPath } from "@/lib/auth-utils";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { bffGet, bffPatch } from "@/lib/server-api";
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
import {
    Sheet,
    SheetBackdrop,
    SheetContent,
    SheetPortal,
} from "@/components/ui/sheet";
import { PhirivoMark } from "@/components/common/PhirivoMark";

type DashboardNavItem = {
    label: string;
    href: string;
    icon: LucideIcon;
};

type DashboardNavGroup = {
    label: string;
    items: DashboardNavItem[];
};

const adminGroups: DashboardNavGroup[] = [
    {
        label: "Workspace",
        items: [
            { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
        ],
    },
    {
        label: "Manage",
        items: [
            { label: "Users", href: "/dashboard/admin/users", icon: Users },
            { label: "Seller applications", href: "/dashboard/admin/sellers", icon: ShieldCheck },
            { label: "Listings", href: "/dashboard/admin/listings", icon: Package },
            { label: "Categories", href: "/dashboard/admin/categories", icon: Tag },
            { label: "Orders", href: "/dashboard/admin/orders", icon: ShoppingBag },
            { label: "Transactions", href: "/dashboard/admin/transactions", icon: CreditCard },
            { label: "Reviews", href: "/dashboard/admin/reviews", icon: MessageSquareText },
        ],
    },
    {
        label: "Account",
        items: [
            { label: "Profile", href: "/dashboard/admin/profile", icon: UserRound },
        ],
    },
];

const buyerGroups: DashboardNavGroup[] = [
    {
        label: "Workspace",
        items: [
            { label: "Overview", href: "/dashboard/user", icon: LayoutDashboard },
            { label: "Orders", href: "/dashboard/user/orders", icon: ShoppingBag },
            { label: "Wishlist", href: "/dashboard/user/wishlist", icon: Heart },
            { label: "Reviews", href: "/dashboard/user/reviews", icon: Star },
            { label: "Become a seller", href: "/dashboard/user/become-seller", icon: Store },
        ],
    },
    {
        label: "Account",
        items: [
            { label: "Profile", href: "/dashboard/user/profile", icon: UserRound },
        ],
    },
];

const sellerGroups: DashboardNavGroup[] = [
    {
        label: "Workspace",
        items: [
            { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
            { label: "My listings", href: "/dashboard/seller/listings", icon: Package },
            { label: "Create listing", href: "/dashboard/seller/listings/create", icon: Tag },
            { label: "Sales", href: "/dashboard/seller/sales", icon: DollarSign },
            { label: "Purchases", href: "/dashboard/seller/purchases", icon: Truck },
        ],
    },
    {
        label: "Account",
        items: [
            { label: "Seller profile", href: "/dashboard/seller/profile", icon: UserRound },
        ],
    },
];

const pendingSellerGroups: DashboardNavGroup[] = [
    {
        label: "Application",
        items: [
            { label: "Application status", href: "/dashboard/seller/pending", icon: ClipboardList },
            { label: "Update application", href: "/dashboard/user/become-seller", icon: Store },
        ],
    },
    {
        label: "Account",
        items: [
            { label: "Profile", href: "/dashboard/user/profile", icon: UserRound },
        ],
    },
];

function getNavigation(user: SessionUser | null): DashboardNavGroup[] {
    let roleGroups = buyerGroups;
    if (user?.role === "admin") {
        roleGroups = adminGroups;
    } else if (user?.role === "seller") {
        roleGroups =
            user.sellerStatus === "approved"
                ? sellerGroups
                : pendingSellerGroups;
    }
    return roleGroups;
}

function getWorkspaceLabel(user: SessionUser | null): string {
    if (user?.role === "admin") return "Admin workspace";
    if (user?.role === "seller") {
        return user.sellerStatus === "approved"
            ? "Seller workspace"
            : "Seller application";
    }
    return "Buyer workspace";
}

function getProfileHref(user: SessionUser | null): string {
    if (user?.role === "admin") return "/dashboard/admin/profile";
    return user?.role === "seller" && user.sellerStatus === "approved"
        ? "/dashboard/seller/profile"
        : "/dashboard/user/profile";
}

function getActiveHref(groups: DashboardNavGroup[], pathname: string): string {
    return groups
        .flatMap((group) => group.items)
        .filter(
            (item) =>
                pathname === item.href || pathname.startsWith(`${item.href}/`),
        )
        .sort((left, right) => right.href.length - left.href.length)[0]?.href ?? "";
}

function DashboardNavigation({
    groups,
    pathname,
    collapsed,
    onNavigate,
}: {
    groups: DashboardNavGroup[];
    pathname: string;
    collapsed: boolean;
    onNavigate?: () => void;
}) {
    const activeHref = getActiveHref(groups, pathname);

    return (
        <nav aria-label="Dashboard navigation" className="space-y-6">
            {groups.map((group) => (
                <section key={group.label} className="space-y-2">
                    {!collapsed && (
                        <p className="px-3 text-xs font-semibold text-muted-foreground">
                            {group.label}
                        </p>
                    )}
                    <ul className="space-y-1">
                        {group.items.map(({ label, href, icon: Icon }) => {
                            const isActive = href === activeHref;

                            return (
                                <li key={href}>
                                    <Link
                                        href={href}
                                        onClick={onNavigate}
                                        title={collapsed ? label : undefined}
                                        aria-label={collapsed ? label : undefined}
                                        aria-current={isActive ? "page" : undefined}
                                        className={cn(
                                            "flex h-9 items-center gap-3 rounded-lg border border-transparent px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                                            isActive &&
                                                "border-primary/10 bg-primary/5 font-semibold text-primary hover:bg-primary/5 hover:text-primary",
                                            collapsed && "justify-center px-0",
                                        )}
                                    >
                                        <Icon aria-hidden="true" className="size-4 shrink-0" />
                                        {!collapsed && <span className="truncate">{label}</span>}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </nav>
    );
}

function DashboardSidebarContent({
    user,
    groups,
    pathname,
    collapsed,
    mobile = false,
    onNavigate,
}: {
    user: SessionUser | null;
    groups: DashboardNavGroup[];
    pathname: string;
    collapsed: boolean;
    mobile?: boolean;
    onNavigate?: () => void;
}) {
    const name = user?.businessName || user?.name || "Phirivo member";
    const initials =
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() || "P";

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div
                className={cn(
                    "flex h-16 shrink-0 items-center border-b border-border px-4",
                    collapsed && "justify-center px-2",
                )}
            >
                <Link
                    href={user ? roleRedirectPath(user) : "/dashboard/user"}
                    onClick={onNavigate}
                    className="flex min-w-0 items-center gap-3"
                    aria-label="Phirivo dashboard"
                >
                    <PhirivoMark className="size-9 shrink-0" />
                    {!collapsed && (
                        <span className="font-display text-lg font-semibold text-primary">
                            Phirivo
                        </span>
                    )}
                </Link>
                {mobile && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="ml-auto"
                        aria-label="Close dashboard navigation"
                        onClick={onNavigate}
                    >
                        <X aria-hidden="true" />
                    </Button>
                )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
                <DashboardNavigation
                    groups={groups}
                    pathname={pathname}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                />
            </div>

            <div
                className={cn(
                    "flex shrink-0 items-center gap-3 border-t border-border p-3",
                    collapsed && "justify-center",
                )}
                title={collapsed ? name : undefined}
            >
                <Avatar className="size-9">
                    {user?.image && <AvatarImage src={user.image} alt="" />}
                    <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                {!collapsed && (
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                            {user?.email || "Marketplace account"}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export function DashboardShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const groups = getNavigation(user);
    const workspaceLabel = getWorkspaceLabel(user);
    const profileHref = getProfileHref(user);
    const queryClient = useQueryClient();
    const notificationsQuery = useQuery({
        queryKey: ["notifications", "mine"],
        queryFn: () =>
            bffGet<{
                notifications: Array<{
                    _id: string;
                    title: string;
                    message: string;
                    isRead: boolean;
                }>;
                unreadCount: number;
            }>("/users/notifications"),
        enabled: Boolean(user),
    });
    const markNotificationsRead = useMutation({
        mutationFn: () => bffPatch("/users/notifications/read", {}),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ["notifications", "mine"],
            });
        },
    });

    async function handleLogout() {
        await logout();
    }

    return (
        <div className="flex min-h-svh bg-background">
            <aside
                className={cn(
                    "sticky top-0 hidden h-svh shrink-0 border-r border-border bg-card transition-[width] duration-200 lg:block",
                    collapsed ? "w-18" : "w-64",
                )}
            >
                <DashboardSidebarContent
                    user={user}
                    groups={groups}
                    pathname={pathname}
                    collapsed={collapsed}
                />
            </aside>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetPortal>
                    <SheetBackdrop />
                    <SheetContent
                        side="left"
                        className="w-[min(88vw,18rem)] rounded-none border-r border-border p-0"
                    >
                        <DialogPrimitive.Title className="sr-only">
                            Dashboard navigation
                        </DialogPrimitive.Title>
                        <DashboardSidebarContent
                            user={user}
                            groups={groups}
                            pathname={pathname}
                            collapsed={false}
                            mobile
                            onNavigate={() => setMobileOpen(false)}
                        />
                    </SheetContent>
                </SheetPortal>
            </Sheet>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background px-4 sm:px-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="hidden lg:inline-flex"
                        aria-label={
                            collapsed ? "Expand sidebar" : "Collapse sidebar"
                        }
                        onClick={() => setCollapsed((value) => !value)}
                    >
                        <PanelLeft aria-hidden="true" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="lg:hidden"
                        aria-label="Open dashboard navigation"
                        onClick={() => setMobileOpen(true)}
                    >
                        <Menu aria-hidden="true" />
                    </Button>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                            Phirivo workspace
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                            {workspaceLabel}
                        </p>
                    </div>

                    <div className="ml-auto flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Open notifications"
                                        onClick={() =>
                                            void markNotificationsRead.mutate()
                                        }
                                    >
                                        <Bell aria-hidden="true" />
                                        {!!notificationsQuery.data
                                            ?.unreadCount && (
                                            <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />
                                        )}
                                    </Button>
                                }
                            />
                            <DropdownMenuPortal>
                                <DropdownMenuPositioner
                                    align="end"
                                    sideOffset={8}
                                >
                                    <DropdownMenuContent className="w-[min(22rem,calc(100vw-2rem))]">
                                        <DropdownMenuLabel>
                                            Notifications
                                        </DropdownMenuLabel>
                                        {notificationsQuery.data?.notifications
                                            .length ? (
                                            notificationsQuery.data.notifications
                                                .slice(0, 8)
                                                .map((notification) => (
                                                    <DropdownMenuItem
                                                        key={notification._id}
                                                        disabled
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold">
                                                                {
                                                                    notification.title
                                                                }
                                                            </p>
                                                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                                {
                                                                    notification.message
                                                                }
                                                            </p>
                                                        </div>
                                                    </DropdownMenuItem>
                                                ))
                                        ) : (
                                            <DropdownMenuItem disabled>
                                                No notifications yet.
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenuPositioner>
                            </DropdownMenuPortal>
                        </DropdownMenu>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            size="sm"
                            className="hidden sm:inline-flex"
                            render={<Link href="/" />}
                        >
                            Marketplace
                            <ArrowUpRight aria-hidden="true" />
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Open account menu"
                                    >
                                        <Avatar className="size-8">
                                            {user?.image && (
                                                <AvatarImage
                                                    src={user.image}
                                                    alt=""
                                                />
                                            )}
                                            <AvatarFallback>
                                                {(user?.name || "P")
                                                    .split(/\s+/)
                                                    .filter(Boolean)
                                                    .slice(0, 2)
                                                    .map((part) => part[0])
                                                    .join("")
                                                    .toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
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
                                                {user?.businessName ||
                                                    user?.name ||
                                                    "Account"}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {user?.email}
                                            </p>
                                        </DropdownMenuLabel>
                                        <DropdownMenuLink href={profileHref}>
                                            <UserRound
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            Profile
                                        </DropdownMenuLink>
                                        <DropdownMenuLink href="/">
                                            <Store
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            View marketplace
                                        </DropdownMenuLink>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleLogout}
                                        >
                                            <LogOut
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            Sign out
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenuPositioner>
                            </DropdownMenuPortal>
                        </DropdownMenu>
                    </div>
                </header>

                <div className="min-w-0 flex-1">
                    <div className="mx-auto w-full max-w-360">{children}</div>
                </div>
            </div>
        </div>
    );
}
