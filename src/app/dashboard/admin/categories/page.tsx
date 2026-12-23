"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    CheckCircle2,
    EyeOff,
    Pencil,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    Tag,
    Trash2,
    X,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetPortal,
} from "@/components/ui/sheet";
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
            setEditingCategory(null);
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
        setSheetOpen(true);
    }

    function openEdit(category: AdminCategory) {
        setEditingCategory(category);
        setName(category.name);
        setDescription(category.description || "");
        setImage(category.image || "");
        setIsActive(category.isActive);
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

    const summaryCards = [
        { label: "Total categories", value: counts.total, icon: Tag },
        { label: "Active", value: counts.active, icon: CheckCircle2 },
        { label: "Inactive", value: counts.inactive, icon: EyeOff },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                    className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
                >
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                            Admin management
                        </p>
                        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                            Manage Categories
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Organize marketplace categories shown in browse and
                            listing creation.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 rounded-xl sm:flex-none"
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
                            Refresh
                        </Button>
                        <Button
                            size="sm"
                            className="flex-1 rounded-xl font-semibold sm:flex-none"
                            onClick={openCreate}
                        >
                            <Plus aria-hidden="true" className="size-4" />
                            New category
                        </Button>
                    </div>
                </motion.div>

                {/* Summary stats */}
                <section
                    aria-label="Category summary"
                    className="grid grid-cols-3 gap-3"
                >
                    {summaryCards.map(({ label, value, icon: Icon }) => (
                        <Card key={label} className="rounded-xl shadow-xs">
                            <CardContent className="flex items-center justify-between gap-2 p-3.5">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-muted-foreground">
                                        {label}
                                    </p>
                                    <p className="mt-0.5 font-display text-xl font-bold tabular-nums sm:text-2xl">
                                        {categoriesQuery.isLoading
                                            ? "—"
                                            : value}
                                    </p>
                                </div>
                                <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:grid">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                {/* Filter toolbar */}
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
                                    onChange={(e) => setSearch(e.target.value)}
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

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                                {STATUS_FILTERS.map((item) => {
                                    const isSelected =
                                        statusFilter === item.value;
                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() =>
                                                setStatusFilter(item.value)
                                            }
                                            className={cn(
                                                "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                                                isSelected
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                            )}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="text-xs font-medium text-muted-foreground">
                                Showing{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {filteredCategories.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {allCategories.length}
                                </span>{" "}
                                categories
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Categories list (compact table on desktop, tight rows on mobile) */}
                {categoriesQuery.isLoading ? (
                    <div className="space-y-2.5">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="h-14 w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : categoriesQuery.isError ? (
                    <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                        <CardContent className="p-6 text-sm text-destructive">
                            Could not load categories. Click Refresh to try
                            again.
                        </CardContent>
                    </Card>
                ) : filteredCategories.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
                                <Tag aria-hidden="true" className="size-5" />
                            </span>
                            <h2 className="mt-4 font-display text-lg font-semibold">
                                {hasActiveFilters
                                    ? "No matching categories"
                                    : "No categories yet"}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {hasActiveFilters
                                    ? "Try changing your search or status filter."
                                    : "Create your first category to organize listings."}
                            </p>
                            <div className="mt-4 flex gap-2">
                                {hasActiveFilters ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="rounded-xl"
                                        onClick={resetFilters}
                                    >
                                        Clear filters
                                    </Button>
                                ) : (
                                    <Button
                                        size="sm"
                                        className="rounded-xl"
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
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Desktop compact table */}
                        <Card className="hidden overflow-hidden rounded-2xl shadow-xs md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border bg-muted/45 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            <th className="px-4 py-3">
                                                Category
                                            </th>
                                            <th className="px-4 py-3">
                                                Description
                                            </th>
                                            <th className="px-4 py-3">
                                                Status
                                            </th>
                                            <th className="px-4 py-3">Added</th>
                                            <th className="px-4 py-3 text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredCategories.map((category) => (
                                            <tr
                                                key={category._id}
                                                className="transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-2.5">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        {category.image ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img
                                                                src={
                                                                    category.image
                                                                }
                                                                alt=""
                                                                className="size-10 shrink-0 rounded-lg border border-border bg-muted object-cover"
                                                            />
                                                        ) : (
                                                            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-primary/5 text-primary">
                                                                <Tag
                                                                    aria-hidden="true"
                                                                    className="size-4"
                                                                />
                                                            </span>
                                                        )}
                                                        <span className="truncate font-semibold text-foreground">
                                                            {category.name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="max-w-xs px-4 py-2.5">
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {category.description ||
                                                            "—"}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5">
                                                    {category.isActive ? (
                                                        <Badge
                                                            variant="outline"
                                                            className="gap-1 border-primary/25 bg-primary/5 text-primary"
                                                        >
                                                            <CheckCircle2
                                                                aria-hidden="true"
                                                                className="size-3"
                                                            />
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="outline"
                                                            className="gap-1 text-muted-foreground"
                                                        >
                                                            <EyeOff
                                                                aria-hidden="true"
                                                                className="size-3"
                                                            />
                                                            Inactive
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted-foreground">
                                                    {formatDate(
                                                        category.createdAt,
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5">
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
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>

                        {/* Mobile compact list cards */}
                        <div className="grid gap-2.5 md:hidden">
                            {filteredCategories.map((category) => (
                                <Card
                                    key={category._id}
                                    className="rounded-xl shadow-xs"
                                >
                                    <CardContent className="space-y-2.5 p-3">
                                        <div className="flex items-center gap-3">
                                            {category.image ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={category.image}
                                                    alt=""
                                                    className="size-11 shrink-0 rounded-lg border border-border bg-muted object-cover"
                                                />
                                            ) : (
                                                <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-primary/5 text-primary">
                                                    <Tag
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </span>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate font-display text-sm font-semibold text-foreground">
                                                        {category.name}
                                                    </p>
                                                    {category.isActive ? (
                                                        <Badge
                                                            variant="outline"
                                                            className="shrink-0 border-primary/25 bg-primary/5 px-1.5 py-0 text-[10px] text-primary"
                                                        >
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="outline"
                                                            className="shrink-0 px-1.5 py-0 text-[10px] text-muted-foreground"
                                                        >
                                                            Inactive
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {category.description ||
                                                        `Added ${formatDate(category.createdAt)}`}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 border-t border-border pt-2.5">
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
                                                    setPendingDelete(category)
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
                    </>
                )}

                {/* Create / Edit Category Sheet */}
                <Sheet
                    open={sheetOpen}
                    onOpenChange={(open) => {
                        if (!open && !saveMutation.isPending) {
                            setSheetOpen(false);
                        }
                    }}
                >
                    <SheetPortal>
                        <SheetBackdrop className="bg-black/35 backdrop-blur-[2px]" />
                        <SheetContent
                            side="right"
                            className="flex h-dvh w-full max-w-full flex-col border-l border-border p-0 sm:w-[28rem]"
                        >
                            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
                                <div className="min-w-0">
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        {editingCategory
                                            ? "Edit category"
                                            : "New category"}
                                    </DialogPrimitive.Title>
                                    <p className="text-xs text-muted-foreground">
                                        {editingCategory
                                            ? "Update details and visibility."
                                            : "Add a category for marketplace listings."}
                                    </p>
                                </div>
                                <SheetClose
                                    render={
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Close category drawer"
                                            className="size-8 shrink-0 rounded-full"
                                        >
                                            <X
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </Button>
                                    }
                                />
                            </div>

                            <form
                                id="admin-category-form"
                                onSubmit={handleSubmit}
                                className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5"
                            >
                                {/* Live image preview */}
                                <div className="overflow-hidden rounded-2xl border border-border bg-muted">
                                    {image.trim() ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={image.trim()}
                                            alt="Category preview"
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
                                                    Image preview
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
                                        className="h-10 rounded-xl"
                                    />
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
                                        onChange={(e) =>
                                            setImage(e.target.value)
                                        }
                                        placeholder="https://example.com/category.jpg"
                                        className="h-10 rounded-xl"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="cat-desc"
                                        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                    >
                                        Description{" "}
                                        <span className="font-normal normal-case">
                                            (optional)
                                        </span>
                                    </label>
                                    <Textarea
                                        id="cat-desc"
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        placeholder="Short note about what belongs here..."
                                        maxLength={500}
                                        rows={3}
                                        className="rounded-xl"
                                    />
                                </div>

                                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/35 p-3.5">
                                    <div>
                                        <p className="text-sm font-semibold">
                                            Visible in marketplace
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Hidden categories cannot be selected
                                            for new listings.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isActive}
                                        onClick={() =>
                                            setIsActive((value) => !value)
                                        }
                                        className={cn(
                                            "relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors",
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

                            <div className="shrink-0 flex gap-2 border-t border-border bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
                                    {saveMutation.isPending
                                        ? "Saving..."
                                        : editingCategory
                                          ? "Save changes"
                                          : "Create category"}
                                </Button>
                            </div>
                        </SheetContent>
                    </SheetPortal>
                </Sheet>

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
                        <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30 backdrop-blur-[2px]" />
                        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-xl">
                            {pendingDelete && (
                                <>
                                    <DialogPrimitive.Title className="font-display text-lg font-bold">
                                        Delete this category?
                                    </DialogPrimitive.Title>
                                    <p className="mt-1.5 text-sm font-medium text-foreground">
                                        {pendingDelete.name}
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        Categories with active listings attached
                                        cannot be deleted. Consider hiding it
                                        instead.
                                    </p>
                                    <div className="mt-6 flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                setPendingDelete(null)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="rounded-xl"
                                            disabled={deleteMutation.isPending}
                                            onClick={() =>
                                                deleteMutation.mutate(
                                                    pendingDelete._id,
                                                )
                                            }
                                        >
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
