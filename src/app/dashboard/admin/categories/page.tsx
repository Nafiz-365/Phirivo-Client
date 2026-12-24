"use client";

import type { ReactNode } from "react";
import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    Eye,
    EyeOff,
    Pencil,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    Tag,
    Trash2,
    X,
    type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { CopyableValueRow } from "@/components/dashboard/CopyableValueRow";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { SidebarPanel } from "@/components/dashboard/SidebarPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { bffDelete, bffGet, bffPatch, bffPost } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface AdminCategory {
    _id: string;
    name: string;
    description?: string;
    image?: string;
    isActive: boolean;
    createdAt?: string;
}

type StatusFilter = "all" | "active" | "inactive";

interface SummaryCardConfig {
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    iconClass: string;
    active: boolean;
    onClick: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
];

function formatDate(dateStr?: string) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function formatCount(value: number) {
    return (Number.isFinite(value) ? value : 0).toLocaleString("en-BD");
}

function CategoryThumb({
    category,
    className,
}: {
    category: AdminCategory;
    className?: string;
}) {
    if (category.image) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={category.image}
                alt=""
                loading="lazy"
                className={cn(
                    "shrink-0 rounded-xl border border-border bg-muted object-cover",
                    className,
                )}
            />
        );
    }
    return (
        <span
            className={cn(
                "grid shrink-0 place-items-center rounded-xl border border-border bg-primary/5 text-primary",
                className,
            )}
        >
            <Tag aria-hidden="true" className="size-4" />
        </span>
    );
}

function StatusBadge({ active }: { active: boolean }) {
    if (active) {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-primary/25 bg-primary/5 text-primary"
            >
                <CheckCircle2 aria-hidden="true" className="size-3" />
                Active
            </Badge>
        );
    }
    return (
        <Badge
            variant="outline"
            className="gap-1 text-muted-foreground"
        >
            <EyeOff aria-hidden="true" className="size-3" />
            Inactive
        </Badge>
    );
}

function Reveal({
    delay = 0,
    className,
    children,
}: {
    delay?: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay, ease: EASE_OUT }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

function SummaryCard({
    label,
    value,
    hint,
    icon: Icon,
    iconClass,
    active,
    onClick,
}: SummaryCardConfig) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "group flex h-full w-full items-center justify-between gap-2.5 rounded-2xl bg-card p-3 text-left text-sm shadow-xs ring-1 ring-foreground/10 transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                active && "ring-2 ring-primary/40",
            )}
        >
            <span className="block min-w-0">
                <span className="block truncate text-xs font-medium text-muted-foreground">
                    {label}
                </span>
                <span className="mt-1 block truncate font-display text-xl font-bold tabular-nums sm:text-2xl">
                    {formatCount(value)}
                </span>
                <span
                    title={hint}
                    className="mt-0.5 block truncate text-[11px] text-muted-foreground"
                >
                    {hint}
                </span>
            </span>
            <span
                className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none",
                    iconClass,
                )}
            >
                <Icon aria-hidden="true" className="size-5" />
            </span>
        </button>
    );
}

function AdminCategoriesSkeleton() {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-6"
        >
            <span className="sr-only">Loading categories...</span>
            <div aria-hidden="true" className="space-y-6">
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between gap-2.5 rounded-2xl bg-card p-3 shadow-xs ring-1 ring-foreground/10"
                        >
                            <div className="min-w-0 flex-1 space-y-2">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-6 w-12" />
                                <Skeleton className="h-3 w-28" />
                            </div>
                            <Skeleton className="size-10 shrink-0 rounded-xl" />
                        </div>
                    ))}
                </section>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="space-y-3 p-4">
                        <Skeleton className="h-10 w-full rounded-xl" />
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-7 w-20 rounded-full"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="overflow-hidden rounded-2xl shadow-xs">
                    <div className="border-b border-border bg-muted/45 px-4 py-3">
                        <Skeleton className="h-3 w-28" />
                    </div>
                    <div className="divide-y divide-border">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={index}
                                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <Skeleton className="size-11 shrink-0 rounded-xl" />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-3 w-52" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-5 w-16 rounded-lg" />
                                    <Skeleton className="h-8 w-16 rounded-lg" />
                                    <Skeleton className="size-8 rounded-lg" />
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default function AdminCategoriesPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

    const [sheetOpen, setSheetOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<AdminCategory | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [imagePreviewFailed, setImagePreviewFailed] = useState(false);

    const [pendingDelete, setPendingDelete] = useState<AdminCategory | null>(
        null,
    );

    const categoriesQuery = useQuery({
        queryKey: ["admin", "categories"],
        queryFn: () =>
            bffGet<{ categories: AdminCategory[] }>("/admin/categories"),
    });

    const saveMutation = useMutation({
        mutationFn: (payload: {
            id?: string;
            name: string;
            description: string;
            image: string;
            isActive: boolean;
        }) => {
            const body = {
                name: payload.name.trim(),
                description: payload.description.trim(),
                image: payload.image.trim(),
                isActive: payload.isActive,
            };
            return payload.id
                ? bffPatch(`/admin/categories/${payload.id}`, body)
                : bffPost("/admin/categories", body);
        },
        onSuccess: (_data, variables) => {
            toast.success(
                variables.id ? "Category updated." : "Category created.",
            );
            setSheetOpen(false);
            void queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const toggleActiveMutation = useMutation({
        mutationFn: ({ id, nextActive }: { id: string; nextActive: boolean }) =>
            bffPatch(`/admin/categories/${id}`, { isActive: nextActive }),
        onSuccess: (_data, variables) => {
            toast.success(
                variables.nextActive
                    ? "Category activated."
                    : "Category deactivated.",
            );
            void queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => bffDelete(`/admin/categories/${id}`),
        onSuccess: () => {
            toast.success("Category deleted.");
            setPendingDelete(null);
            void queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
            void queryClient.invalidateQueries({
                queryKey: ["admin", "stats"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const allCategories = useMemo(
        () => categoriesQuery.data?.categories ?? [],
        [categoriesQuery.data?.categories],
    );

    const counts = useMemo(() => {
        let active = 0;
        let inactive = 0;
        for (const cat of allCategories) {
            if (cat.isActive) active += 1;
            else inactive += 1;
        }
        return { total: allCategories.length, active, inactive };
    }, [allCategories]);

    const statusCounts: Record<StatusFilter, number> = {
        all: counts.total,
        active: counts.active,
        inactive: counts.inactive,
    };

    const filteredCategories = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allCategories.filter((cat) => {
            if (statusFilter === "active" && !cat.isActive) return false;
            if (statusFilter === "inactive" && cat.isActive) return false;
            if (q) {
                const hay = [cat.name, cat.description]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [allCategories, search, statusFilter]);

    const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all";

    function openCreate() {
        setEditingCategory(null);
        setName("");
        setDescription("");
        setImage("");
        setIsActive(true);
        setImagePreviewFailed(false);
        setSheetOpen(true);
    }

    function openEdit(category: AdminCategory) {
        setEditingCategory(category);
        setName(category.name);
        setDescription(category.description || "");
        setImage(category.image || "");
        setIsActive(category.isActive);
        setImagePreviewFailed(false);
        setSheetOpen(true);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (name.trim().length < 2) {
            toast.error("Category name must be at least 2 characters.");
            return;
        }
        saveMutation.mutate({
            id: editingCategory?._id,
            name,
            description,
            image,
            isActive,
        });
    }

    function resetFilters() {
        setSearch("");
        setStatusFilter("all");
    }

    const togglingId = toggleActiveMutation.isPending
        ? toggleActiveMutation.variables?.id
        : null;

    const summaryCards: Array<SummaryCardConfig & { key: StatusFilter }> = [
        {
            key: "all",
            label: "Total categories",
            value: counts.total,
            hint: "All marketplace categories",
            icon: Tag,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "all",
            onClick: () => setStatusFilter("all"),
        },
        {
            key: "active",
            label: "Active",
            value: counts.active,
            hint: "Visible to buyers",
            icon: CheckCircle2,
            iconClass: "bg-primary/10 text-primary",
            active: statusFilter === "active",
            onClick: () => setStatusFilter("active"),
        },
        {
            key: "inactive",
            label: "Inactive",
            value: counts.inactive,
            hint:
                counts.inactive > 0
                    ? "Hidden from marketplace"
                    : "No hidden categories",
            icon: EyeOff,
            iconClass: "bg-muted text-muted-foreground",
            active: statusFilter === "inactive",
            onClick: () => setStatusFilter("inactive"),
        },
    ];

    const previewUrl = image.trim();
    const showImagePreview = Boolean(previewUrl) && !imagePreviewFailed;

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Admin management"
                    title="Manage categories"
                    description="Organize marketplace categories shown in browse and listing creation."
                >
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        disabled={categoriesQuery.isFetching}
                        onClick={() => void categoriesQuery.refetch()}
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={cn(
                                "size-4",
                                categoriesQuery.isFetching && "animate-spin",
                            )}
                        />
                        Refresh
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        className="h-10 rounded-xl font-semibold"
                        onClick={openCreate}
                    >
                        <Plus aria-hidden="true" className="size-4" />
                        New category
                    </Button>
                </DashboardPageHeader>

                {categoriesQuery.isLoading ? (
                    <AdminCategoriesSkeleton />
                ) : categoriesQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                            <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle
                                    aria-hidden="true"
                                    className="size-5"
                                />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                Could not load categories
                            </h2>
                            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                Check your connection and try again.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-5 h-10 rounded-xl"
                                disabled={categoriesQuery.isFetching}
                                onClick={() => void categoriesQuery.refetch()}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        categoriesQuery.isFetching &&
                                            "animate-spin",
                                    )}
                                />
                                Try again
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <section
                            aria-label="Category summary"
                            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                        >
                            {summaryCards.map(
                                ({ key, ...card }, index) => (
                                    <Reveal
                                        key={key}
                                        delay={index * 0.04}
                                        className="min-w-0"
                                    >
                                        <SummaryCard {...card} />
                                    </Reveal>
                                ),
                            )}
                        </section>

                        <Reveal delay={0.16} className="min-w-0">
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="space-y-3 p-4">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                        <div className="relative flex-1">
                                            <Search
                                                aria-hidden="true"
                                                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            />
                                            <Input
                                                value={search}
                                                onChange={(e) =>
                                                    setSearch(e.target.value)
                                                }
                                                suppressHydrationWarning
                                                placeholder="Search categories by name or description..."
                                                aria-label="Search categories"
                                                className="h-10 rounded-xl pl-9 pr-9"
                                            />
                                            {search && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear search"
                                                    onClick={() => setSearch("")}
                                                    className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                                                >
                                                    <X
                                                        aria-hidden="true"
                                                        className="size-3.5"
                                                    />
                                                </button>
                                            )}
                                        </div>

                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-10 rounded-xl"
                                                onClick={resetFilters}
                                            >
                                                <RotateCcw
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Reset
                                            </Button>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Status
                                            </span>
                                            {STATUS_FILTERS.map((item) => {
                                                const isActive =
                                                    statusFilter ===
                                                    item.value;
                                                return (
                                                    <button
                                                        key={item.value}
                                                        type="button"
                                                        aria-pressed={isActive}
                                                        onClick={() =>
                                                            setStatusFilter(
                                                                item.value,
                                                            )
                                                        }
                                                        className={cn(
                                                            "inline-flex cursor-pointer items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                                                            isActive
                                                                ? "border-primary bg-primary text-primary-foreground"
                                                                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                                        )}
                                                    >
                                                        {item.label}
                                                        <span
                                                            className={cn(
                                                                "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                                                                isActive
                                                                    ? "bg-primary-foreground/20 text-primary-foreground"
                                                                    : "bg-muted text-muted-foreground",
                                                            )}
                                                        >
                                                            {
                                                                statusCounts[
                                                                    item.value
                                                                ]
                                                            }
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <p className="shrink-0 text-xs font-medium text-muted-foreground">
                                            Showing{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    filteredCategories.length,
                                                )}
                                            </span>{" "}
                                            of{" "}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {formatCount(
                                                    allCategories.length,
                                                )}
                                            </span>{" "}
                                            categories
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Reveal>

                        {filteredCategories.length === 0 ? (
                            <Reveal delay={0.2} className="min-w-0">
                                <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-xs">
                                    <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                        <Tag
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <h2 className="mt-4 font-display text-lg font-semibold">
                                        {hasActiveFilters
                                            ? "No matching categories"
                                            : "No categories yet"}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                        {hasActiveFilters
                                            ? "Try changing your search or status filter."
                                            : "Create your first category to organize listings."}
                                    </p>
                                    {hasActiveFilters ? (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="mt-4 h-9 rounded-xl"
                                            onClick={resetFilters}
                                        >
                                            Clear filters
                                        </Button>
                                    ) : (
                                        <Button
                                            size="sm"
                                            className="mt-4 h-9 rounded-xl"
                                            onClick={openCreate}
                                        >
                                            <Plus
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                            New category
                                        </Button>
                                    )}
                                </div>
                            </Reveal>
                        ) : (
                            <Reveal
                                delay={0.2}
                                className="min-w-0 space-y-3"
                            >
                                {/* Desktop table */}
                                <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
                                            <caption className="sr-only">
                                                Marketplace categories with
                                                visibility status, description,
                                                creation date, and management
                                                actions.
                                            </caption>
                                            <thead>
                                                <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Category
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Description
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Status
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3"
                                                    >
                                                        Added
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-4 py-3 text-right"
                                                    >
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {filteredCategories.map(
                                                    (category) => (
                                                        <tr
                                                            key={category._id}
                                                            className="transition-colors hover:bg-muted/30"
                                                        >
                                                            <td className="px-4 py-3">
                                                                <div className="flex min-w-0 items-center gap-3">
                                                                    <CategoryThumb
                                                                        category={
                                                                            category
                                                                        }
                                                                        className="size-11"
                                                                    />
                                                                    <span className="truncate font-semibold text-foreground">
                                                                        {
                                                                            category.name
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="max-w-xs px-4 py-3">
                                                                <p
                                                                    title={
                                                                        category.description ||
                                                                        undefined
                                                                    }
                                                                    className="truncate text-xs text-muted-foreground"
                                                                >
                                                                    {category.description ||
                                                                        "—"}
                                                                </p>
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3">
                                                                <StatusBadge
                                                                    active={
                                                                        category.isActive
                                                                    }
                                                                />
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <CalendarDays
                                                                        aria-hidden="true"
                                                                        className="size-3.5"
                                                                    />
                                                                    {formatDate(
                                                                        category.createdAt,
                                                                    )}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-8 rounded-lg"
                                                                        onClick={() =>
                                                                            openEdit(
                                                                                category,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Pencil
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                        Edit
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-8 rounded-lg"
                                                                        disabled={
                                                                            toggleActiveMutation.isPending
                                                                        }
                                                                        onClick={() =>
                                                                            toggleActiveMutation.mutate(
                                                                                {
                                                                                    id: category._id,
                                                                                    nextActive:
                                                                                        !category.isActive,
                                                                                },
                                                                            )
                                                                        }
                                                                    >
                                                                        {togglingId ===
                                                                        category._id ? (
                                                                            <RefreshCw
                                                                                aria-hidden="true"
                                                                                className="size-3.5 animate-spin"
                                                                            />
                                                                        ) : category.isActive ? (
                                                                            <EyeOff
                                                                                aria-hidden="true"
                                                                                className="size-3.5"
                                                                            />
                                                                        ) : (
                                                                            <Eye
                                                                                aria-hidden="true"
                                                                                className="size-3.5"
                                                                            />
                                                                        )}
                                                                        {category.isActive
                                                                            ? "Hide"
                                                                            : "Activate"}
                                                                    </Button>
                                                                    <Button
                                                                        size="icon"
                                                                        variant="destructive"
                                                                        className="size-8 shrink-0 rounded-lg"
                                                                        aria-label={`Delete ${category.name}`}
                                                                        title="Delete category"
                                                                        disabled={
                                                                            deleteMutation.isPending
                                                                        }
                                                                        onClick={() =>
                                                                            setPendingDelete(
                                                                                category,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2
                                                                            aria-hidden="true"
                                                                            className="size-3.5"
                                                                        />
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>

                                {/* Mobile cards */}
                                <div className="grid gap-3 md:hidden">
                                    {filteredCategories.map((category) => (
                                        <Card
                                            key={category._id}
                                            className="rounded-2xl shadow-xs"
                                        >
                                            <CardContent className="space-y-3 p-3.5">
                                                <div className="flex items-center gap-3">
                                                    <CategoryThumb
                                                        category={category}
                                                        className="size-12"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="truncate font-display text-sm font-semibold text-foreground">
                                                                {
                                                                    category.name
                                                                }
                                                            </p>
                                                            <div className="shrink-0">
                                                                <StatusBadge
                                                                    active={
                                                                        category.isActive
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                                            {category.description ||
                                                                "No description provided"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <CalendarDays
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Added{" "}
                                                        {formatDate(
                                                            category.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5 border-t border-border pt-3">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 flex-1 rounded-lg"
                                                        onClick={() =>
                                                            openEdit(category)
                                                        }
                                                    >
                                                        <Pencil
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 flex-1 rounded-lg"
                                                        disabled={
                                                            toggleActiveMutation.isPending
                                                        }
                                                        onClick={() =>
                                                            toggleActiveMutation.mutate(
                                                                {
                                                                    id: category._id,
                                                                    nextActive:
                                                                        !category.isActive,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        {togglingId ===
                                                        category._id ? (
                                                            <RefreshCw
                                                                aria-hidden="true"
                                                                className="size-3.5 animate-spin"
                                                            />
                                                        ) : category.isActive ? (
                                                            <EyeOff
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                        ) : (
                                                            <Eye
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                        )}
                                                        {category.isActive
                                                            ? "Hide"
                                                            : "Activate"}
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="destructive"
                                                        className="size-8 shrink-0 rounded-lg"
                                                        aria-label={`Delete ${category.name}`}
                                                        disabled={
                                                            deleteMutation.isPending
                                                        }
                                                        onClick={() =>
                                                            setPendingDelete(
                                                                category,
                                                            )
                                                        }
                                                    >
                                                        <Trash2
                                                            aria-hidden="true"
                                                            className="size-3.5"
                                                        />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </Reveal>
                        )}
                    </>
                )}

                {/* Create / Edit Category Sheet */}
                <SidebarPanel
                    open={sheetOpen}
                    onOpenChange={(open) => {
                        if (open) {
                            setSheetOpen(true);
                        } else if (!saveMutation.isPending) {
                            setSheetOpen(false);
                        }
                    }}
                    onOpenChangeComplete={(open) => {
                        if (!open) setEditingCategory(null);
                    }}
                    title={editingCategory ? "Edit category" : "New category"}
                    description={
                        editingCategory
                            ? "Update details and visibility."
                            : "Add a category for marketplace listings."
                    }
                    icon={<Tag aria-hidden="true" className="size-5" />}
                    closeLabel="Close category drawer"
                    closeDisabled={saveMutation.isPending}
                    footer={
                        <div className="flex w-full gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10 flex-1 rounded-xl"
                                disabled={saveMutation.isPending}
                                onClick={() => setSheetOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                form="admin-category-form"
                                className="h-10 flex-1 rounded-xl font-semibold"
                                disabled={
                                    saveMutation.isPending ||
                                    name.trim().length < 2
                                }
                            >
                                {saveMutation.isPending && (
                                    <RefreshCw
                                        aria-hidden="true"
                                        className="size-4 animate-spin"
                                    />
                                )}
                                {saveMutation.isPending
                                    ? "Saving..."
                                    : editingCategory
                                      ? "Save changes"
                                      : "Create category"}
                            </Button>
                        </div>
                    }
                >
                    <form
                        id="admin-category-form"
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        {editingCategory && (
                            <section className="space-y-2">
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    Category metadata
                                </h3>
                                <Card className="rounded-2xl py-0 text-xs shadow-xs">
                                    <CardContent className="p-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="flex items-center gap-1.5 text-muted-foreground">
                                                <CalendarDays
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Created
                                            </span>
                                            <span className="text-right font-medium text-foreground">
                                                {formatDate(
                                                    editingCategory.createdAt,
                                                )}
                                            </span>
                                        </div>
                                        <div className="mt-3 border-t border-border/70 pt-3">
                                            <CopyableValueRow
                                                label="Category ID"
                                                value={editingCategory._id}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            </section>
                        )}

                        {/* Live image preview */}
                                <div className="overflow-hidden rounded-2xl border border-border bg-muted shadow-xs">
                                    {showImagePreview ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            key={previewUrl}
                                            src={previewUrl}
                                            alt="Category preview"
                                            onError={() =>
                                                setImagePreviewFailed(true)
                                            }
                                            className="aspect-16/9 w-full object-cover"
                                        />
                                    ) : (
                                        <div className="grid aspect-16/9 w-full place-items-center bg-gradient-to-br from-primary/10 via-muted to-accent/10 text-muted-foreground">
                                            <div className="flex flex-col items-center gap-1.5">
                                                <Tag
                                                    aria-hidden="true"
                                                    className="size-7 text-primary/60"
                                                />
                                                <span className="text-xs">
                                                    {imagePreviewFailed
                                                        ? "Image preview unavailable"
                                                        : "Image preview"}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="cat-name"
                                        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                    >
                                        Category name
                                    </label>
                                    <Input
                                        id="cat-name"
                                        value={name}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        placeholder="e.g. Electronics"
                                        minLength={2}
                                        maxLength={80}
                                        required
                                        className="h-10 rounded-xl bg-card"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        {name.trim().length}/80 characters
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="cat-image"
                                        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                    >
                                        Image URL{" "}
                                        <span className="font-normal normal-case">
                                            (optional)
                                        </span>
                                    </label>
                                    <Input
                                        id="cat-image"
                                        type="url"
                                        value={image}
                                        onChange={(e) => {
                                            setImage(e.target.value);
                                            setImagePreviewFailed(false);
                                        }}
                                        placeholder="https://example.com/category.jpg"
                                        className="h-10 rounded-xl bg-card"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <label
                                            htmlFor="cat-desc"
                                            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                        >
                                            Description{" "}
                                            <span className="font-normal normal-case">
                                                (optional)
                                            </span>
                                        </label>
                                        <span className="text-[11px] text-muted-foreground tabular-nums">
                                            {description.length}/500
                                        </span>
                                    </div>
                                    <Textarea
                                        id="cat-desc"
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        placeholder="Short note about what belongs here..."
                                        maxLength={500}
                                        rows={3}
                                        className="rounded-xl bg-card"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold">
                                            Visible in marketplace
                                        </p>
                                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                            Hidden categories cannot be selected
                                            for new listings.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isActive}
                                        aria-label="Visible in marketplace"
                                        onClick={() =>
                                            setIsActive((value) => !value)
                                        }
                                        className={cn(
                                            "relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                                            isActive
                                                ? "bg-primary"
                                                : "bg-border",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow-xs transition-transform",
                                                isActive && "translate-x-5",
                                            )}
                                        />
                                    </button>
                                </div>
                    </form>
                </SidebarPanel>

                {/* Delete confirmation modal */}
                <DialogPrimitive.Root
                    open={Boolean(pendingDelete)}
                    onOpenChange={(open) => {
                        if (!open && !deleteMutation.isPending) {
                            setPendingDelete(null);
                        }
                    }}
                >
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/35 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6">
                            {pendingDelete && (
                                <>
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                            <Trash2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <DialogPrimitive.Title className="font-display text-lg font-bold">
                                                Delete this category?
                                            </DialogPrimitive.Title>
                                            <DialogPrimitive.Description className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                                Categories with active listings
                                                attached cannot be deleted.
                                                Consider hiding it instead.
                                            </DialogPrimitive.Description>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/35 p-3">
                                        <CategoryThumb
                                            category={pendingDelete}
                                            className="size-11"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-foreground">
                                                {pendingDelete.name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {pendingDelete.description ||
                                                    "No description provided"}
                                            </p>
                                        </div>
                                        <div className="ml-auto hidden shrink-0 sm:block">
                                            <StatusBadge
                                                active={pendingDelete.isActive}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 rounded-xl"
                                            disabled={
                                                deleteMutation.isPending
                                            }
                                            onClick={() =>
                                                setPendingDelete(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-10 rounded-xl"
                                            disabled={
                                                deleteMutation.isPending
                                            }
                                            onClick={() =>
                                                deleteMutation.mutate(
                                                    pendingDelete._id,
                                                )
                                            }
                                        >
                                            {deleteMutation.isPending ? (
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Trash2
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {deleteMutation.isPending
                                                ? "Deleting..."
                                                : "Delete category"}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </DialogPrimitive.Popup>
                    </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
            </main>
        </MotionConfig>
    );
}
