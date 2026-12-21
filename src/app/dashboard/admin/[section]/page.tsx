"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { bffDelete, bffGet, bffPatch, bffPost } from "@/lib/server-api";

interface NamedRecord {
    _id: string;
    name?: string;
    email?: string;
    title?: string;
    status?: string;
    isBanned?: boolean;
    sellerStatus?: string;
    amount?: number;
    transactionId?: string;
    paymentStatus?: string;
    isFeatured?: boolean;
    rating?: number;
    comment?: string;
    image?: string;
    businessName?: string;
    userId?: string;
    role?: string;
    nidOrDocument?: string;
    description?: string;
    isActive?: boolean;
}

const titles: Record<string, string> = {
    users: "Manage Users",
    sellers: "Manage Sellers",
    listings: "Manage Listings",
    categories: "Manage Categories",
    orders: "Manage Orders",
    transactions: "Manage Transactions",
    reviews: "Manage Reviews",
};

export default function AdminSectionPage() {
    const params = useParams<{ section: string }>();
    const section = params.section;
    const queryClient = useQueryClient();
    const [userSearch, setUserSearch] = useState("");
    const [sellerStatusFilter, setSellerStatusFilter] = useState("pending");
    const [listingSearch, setListingSearch] = useState("");
    const [listingStatusFilter, setListingStatusFilter] = useState("");
    const [listingSort, setListingSort] = useState("newest");
    const [categoryName, setCategoryName] = useState("");
    const [categoryDescription, setCategoryDescription] = useState("");
    const [categoryImage, setCategoryImage] = useState("");
    const [orderSearch, setOrderSearch] = useState("");
    const [orderStatusFilter, setOrderStatusFilter] = useState("");
    const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
    const [orderDateFrom, setOrderDateFrom] = useState("");
    const [orderDateTo, setOrderDateTo] = useState("");
    const [transactionSearch, setTransactionSearch] = useState("");
    const [transactionStatusFilter, setTransactionStatusFilter] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

    const endpoint =
        section === "sellers"
            ? "/seller-applications"
            : section === "transactions"
              ? "/admin/payments"
              : section === "reviews"
                ? "/admin/reviews"
                : `/admin/${section}`;

    const sectionQuery = useQuery({
        queryKey: [
            "admin",
            section,
            userSearch,
            sellerStatusFilter,
            listingSearch,
            listingStatusFilter,
            listingSort,
            orderSearch,
            orderStatusFilter,
            paymentStatusFilter,
            orderDateFrom,
            orderDateTo,
            transactionSearch,
            transactionStatusFilter,
        ],
        queryFn: async () => {
            const searchParams = new URLSearchParams();
            if (section === "users" && userSearch.trim()) {
                searchParams.set("search", userSearch.trim());
            }
            if (section === "sellers" && sellerStatusFilter !== "all") {
                searchParams.set("status", sellerStatusFilter);
            }
            if (section === "listings") {
                if (listingSearch.trim()) {
                    searchParams.set("search", listingSearch.trim());
                }
                if (listingStatusFilter) {
                    searchParams.set("status", listingStatusFilter);
                }
                searchParams.set("sort", listingSort);
            }
            if (section === "orders") {
                if (orderSearch.trim()) searchParams.set("search", orderSearch.trim());
                if (orderStatusFilter) searchParams.set("status", orderStatusFilter);
                if (paymentStatusFilter) searchParams.set("paymentStatus", paymentStatusFilter);
                if (orderDateFrom) searchParams.set("from", orderDateFrom);
                if (orderDateTo) searchParams.set("to", orderDateTo);
            }
            if (section === "transactions") {
                if (transactionSearch.trim()) searchParams.set("search", transactionSearch.trim());
                if (transactionStatusFilter) searchParams.set("status", transactionStatusFilter);
            }
            const suffix = searchParams.size
                ? `?${searchParams.toString()}`
                : "";
            const requestEndpoint = `${endpoint}${suffix}`;
            if (section === "sellers") {
                return bffGet<{ applications: NamedRecord[] }>(requestEndpoint);
            }
            if (section === "users") {
                return bffGet<{ users: NamedRecord[] }>(requestEndpoint);
            }
            if (section === "listings") {
                return bffGet<{ listings: NamedRecord[] }>(requestEndpoint);
            }
            if (section === "categories") {
                return bffGet<{ categories: NamedRecord[] }>(endpoint);
            }
            if (section === "orders") {
                return bffGet<{ orders: NamedRecord[] }>(endpoint);
            }
            if (section === "transactions") {
                return bffGet<{ payments: NamedRecord[] }>(endpoint);
            }
            return bffGet<{ reviews: NamedRecord[] }>(endpoint);
        },
    });

    const categoryMutation = useMutation({
        mutationFn: (category: {
            id?: string;
            name: string;
            description: string;
            image: string;
            isActive: boolean;
        }) => {
            const body = {
                name: category.name.trim(),
                description: category.description.trim(),
                image: category.image.trim(),
                isActive: category.isActive,
            };
            return category.id
                ? bffPatch(`/admin/categories/${category.id}`, body)
                : bffPost("/admin/categories", body);
        },
        onSuccess: () => {
            toast.success(editingCategoryId ? "Category updated." : "Category created.");
            setCategoryName("");
            setCategoryDescription("");
            setCategoryImage("");
            setEditingCategoryId(null);
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
            void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
            void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const deleteCategoryMutation = useMutation({
        mutationFn: (id: string) => bffDelete(`/admin/categories/${id}`),
        onSuccess: () => {
            toast.success("Category deleted.");
            void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
            void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const records: NamedRecord[] =
        section === "sellers"
            ? ((sectionQuery.data as { applications?: NamedRecord[] } | undefined)?.applications || [])
            : section === "users"
              ? ((sectionQuery.data as { users?: NamedRecord[] } | undefined)?.users || [])
              : section === "listings"
                ? ((sectionQuery.data as { listings?: NamedRecord[] } | undefined)?.listings || [])
                : section === "categories"
                  ? ((sectionQuery.data as { categories?: NamedRecord[] } | undefined)?.categories || [])
                  : section === "orders"
                    ? ((sectionQuery.data as { orders?: NamedRecord[] } | undefined)?.orders || [])
                    : section === "transactions"
                      ? ((sectionQuery.data as { payments?: NamedRecord[] } | undefined)?.payments || [])
                      : ((sectionQuery.data as { reviews?: NamedRecord[] } | undefined)?.reviews || []);

    const actionMutation = useMutation({
        mutationFn: async (action: { recordId: string; kind: string }) => {
            if (section === "users" && action.kind === "ban") {
                return bffPatch("/admin/users/" + action.recordId, {
                    isBanned: true,
                });
            }
            if (section === "users" && action.kind === "unban") {
                return bffPatch("/admin/users/" + action.recordId, {
                    isBanned: false,
                });
            }
            if (section === "users" && action.kind === "promote") {
                return bffPatch("/admin/users/" + action.recordId, {
                    role: "seller",
                    sellerStatus: "approved",
                });
            }
            if (section === "users" && action.kind === "suspend") {
                return bffPatch("/admin/users/" + action.recordId, {
                    sellerStatus: "suspended",
                    status: "suspended",
                });
            }
            if (section === "users" && action.kind === "unsuspend") {
                return bffPatch("/admin/users/" + action.recordId, {
                    sellerStatus: "approved",
                    status: "active",
                });
            }
            if (section === "sellers") {
                if (action.kind === "suspend" || action.kind === "unsuspend") {
                    return bffPatch("/admin/users/" + action.recordId, {
                        sellerStatus:
                            action.kind === "suspend" ? "suspended" : "approved",
                        status: action.kind === "suspend" ? "suspended" : "active",
                    });
                }
                return bffPatch("/seller-applications/" + action.recordId, {
                    status: action.kind,
                });
            }
            if (section === "categories") {
                return bffPatch("/admin/categories/" + action.recordId, {
                    isActive: action.kind === "activate",
                });
            }
            if (section === "listings") {
                if (action.kind === "feature" || action.kind === "unfeature") {
                    return bffPatch(
                        "/listings/" + action.recordId + "/feature",
                        { isFeatured: action.kind === "feature" },
                    );
                }
                return bffPatch(
                    "/listings/" + action.recordId + "/status",
                    { status: action.kind },
                );
            }
            if (section === "reviews") {
                return bffDelete("/reviews/" + action.recordId);
            }
            if (section === "orders" && action.kind === "refund") {
                return bffPatch(
                    "/admin/orders/" + action.recordId + "/refund",
                    {},
                );
            }
            return bffPatch("/admin/" + section + "/" + action.recordId, {});
        },
        onSuccess: () => {
            toast.success("Admin action completed.");
            void queryClient.invalidateQueries({ queryKey: ["admin", section] });
            void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
            if (section === "categories") {
                void queryClient.invalidateQueries({ queryKey: ["categories"] });
            }
        },
        onError: (error: Error) => toast.error(error.message),
    });

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Admin management</p>
                <h1 className="font-display text-3xl font-bold">
                    {titles[section] || "Admin"}
                </h1>
            </div>
            {section === "users" && (
                <Input
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search users by name or email"
                    aria-label="Search users by name or email"
                    className="max-w-md"
                />
            )}
            {section === "sellers" && (
                <select
                    value={sellerStatusFilter}
                    onChange={(event) => setSellerStatusFilter(event.target.value)}
                    aria-label="Filter seller applications by status"
                    className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
                >
                    <option value="all">All applications</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                </select>
            )}
            {section === "listings" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <Input
                        value={listingSearch}
                        onChange={(event) =>
                            setListingSearch(event.target.value)
                        }
                        placeholder="Search listing title or description"
                        aria-label="Search listings"
                    />
                    <select
                        value={listingStatusFilter}
                        onChange={(event) =>
                            setListingStatusFilter(event.target.value)
                        }
                        aria-label="Filter listing status"
                        className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
                    >
                        <option value="">All listing statuses</option>
                        {[
                            "pending",
                            "approved",
                            "rejected",
                            "sold",
                            "active",
                        ].map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>
                    <select
                        value={listingSort}
                        onChange={(event) =>
                            setListingSort(event.target.value)
                        }
                        aria-label="Sort listings"
                        className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
                    >
                        <option value="newest">Newest</option>
                        <option value="priceAsc">Price: low to high</option>
                        <option value="priceDesc">Price: high to low</option>
                        <option value="popularity">Most popular</option>
                    </select>
                </div>
            )}
            {section === "orders" && (
                <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                        Search
                        <Input
                            value={orderSearch}
                            onChange={(event) =>
                                setOrderSearch(event.target.value)
                            }
                            placeholder="Order ID or user"
                            aria-label="Search orders"
                            className="h-10"
                        />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                        Order status
                        <select
                            value={orderStatusFilter}
                            onChange={(event) =>
                                setOrderStatusFilter(event.target.value)
                            }
                            aria-label="Filter order status"
                            className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                        >
                            <option value="">All order statuses</option>
                            {[
                                "pending",
                                "confirmed",
                                "shipped",
                                "delivered",
                                "cancelled",
                                "refunded",
                            ].map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                        Payment status
                        <select
                            value={paymentStatusFilter}
                            onChange={(event) =>
                                setPaymentStatusFilter(event.target.value)
                            }
                            aria-label="Filter payment status"
                            className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                        >
                            <option value="">All payment statuses</option>
                            {["unpaid", "paid", "failed", "refunded"].map(
                                (status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ),
                            )}
                        </select>
                    </label>
                    <fieldset className="min-w-0 space-y-1.5">
                        <legend className="text-xs font-medium text-muted-foreground">
                            Date range
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                            <label className="min-w-0 space-y-1 text-[11px] text-muted-foreground">
                                From
                                <Input
                                    type="date"
                                    value={orderDateFrom}
                                    onChange={(event) =>
                                        setOrderDateFrom(event.target.value)
                                    }
                                    aria-label="Filter orders from date"
                                    className="h-10 min-w-0 px-2"
                                />
                            </label>
                            <label className="min-w-0 space-y-1 text-[11px] text-muted-foreground">
                                To
                                <Input
                                    type="date"
                                    value={orderDateTo}
                                    onChange={(event) =>
                                        setOrderDateTo(event.target.value)
                                    }
                                    aria-label="Filter orders to date"
                                    className="h-10 min-w-0 px-2"
                                />
                            </label>
                        </div>
                    </fieldset>
                </div>
            )}
            {section === "transactions" && (
                <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                        value={transactionSearch}
                        onChange={(event) => setTransactionSearch(event.target.value)}
                        placeholder="Search transaction or order ID"
                        aria-label="Search transactions"
                    />
                    <select
                        value={transactionStatusFilter}
                        onChange={(event) => setTransactionStatusFilter(event.target.value)}
                        aria-label="Filter transaction status"
                        className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
                    >
                        <option value="">All transaction statuses</option>
                        {["pending", "paid", "failed", "refunded"].map((status) => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                </div>
            )}
            {section === "categories" && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        categoryMutation.mutate({
                            id: editingCategoryId ?? undefined,
                            name: categoryName,
                            description: categoryDescription,
                            image: categoryImage,
                            isActive:
                                records.find((record) => record._id === editingCategoryId)
                                    ?.isActive ?? true,
                        });
                    }}
                    className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2"
                >
                    <Input
                        value={categoryName}
                        onChange={(event) => setCategoryName(event.target.value)}
                        placeholder="Category name"
                        aria-label="Category name"
                        minLength={2}
                        required
                    />
                    <Input
                        value={categoryImage}
                        onChange={(event) => setCategoryImage(event.target.value)}
                        placeholder="Image URL (optional)"
                        aria-label="Category image URL"
                        type="url"
                    />
                    <Textarea
                        value={categoryDescription}
                        onChange={(event) => setCategoryDescription(event.target.value)}
                        placeholder="Description (optional)"
                        aria-label="Category description"
                        className="sm:col-span-2"
                    />
                    <div className="flex gap-2 sm:col-span-2">
                        <Button type="submit" disabled={categoryMutation.isPending}>
                            {categoryMutation.isPending
                                ? "Saving..."
                                : editingCategoryId
                                  ? "Save Category"
                                  : "Create Category"}
                        </Button>
                        {editingCategoryId && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setEditingCategoryId(null);
                                    setCategoryName("");
                                    setCategoryDescription("");
                                    setCategoryImage("");
                                }}
                            >
                                Cancel
                            </Button>
                        )}
                    </div>
                </form>
            )}
            {sectionQuery.isLoading ? (
                <div className="space-y-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-20 w-full" />
                    ))}
                </div>
            ) : sectionQuery.isError ? (
                <div className="rounded-xl border border-destructive/20 p-6 text-sm text-destructive">
                    Could not load {titles[section] || "records"}.
                </div>
            ) : records.length ? (
                <div className="grid gap-3">
                    {records.map((record) => (
                        <article
                            key={record._id}
                            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="min-w-0">
                                <p className="truncate font-display font-medium">
                                    {record.title ||
                                        record.name ||
                                        record.businessName ||
                                        record.email ||
                                        record.transactionId ||
                                        record._id}
                                </p>
                                {section === "categories" && record.description && (
                                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                        {record.description}
                                    </p>
                                )}
                                <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                                    {record.email && <span>{record.email}</span>}
                                    {record.status && (
                                        <Badge variant="outline" className="capitalize">
                                            {record.status}
                                        </Badge>
                                    )}
                                    {record.sellerStatus && (
                                        <Badge variant="outline" className="capitalize">
                                            {record.sellerStatus}
                                        </Badge>
                                    )}
                                    {section === "categories" &&
                                        record.isActive !== undefined && (
                                            <Badge
                                                variant={record.isActive ? "secondary" : "outline"}
                                            >
                                                {record.isActive ? "Active" : "Inactive"}
                                            </Badge>
                                        )}
                                    {record.amount !== undefined && (
                                        <span>{record.amount.toLocaleString("en-BD")} BDT</span>
                                    )}
                                    {record.rating !== undefined && (
                                        <span>{record.rating}/5</span>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {section === "sellers" && record.nidOrDocument && (
                                    <Button
                                        nativeButton={false}
                                        size="sm"
                                        variant="outline"
                                        render={
                                            <a
                                                href={`/api/admin/seller-applications/${record._id}/document`}
                                                target="_blank"
                                                rel="noreferrer"
                                            />
                                        }
                                    >
                                        View Document
                                    </Button>
                                )}
                                {section === "users" && (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: record.isBanned ? "unban" : "ban",
                                                })
                                            }
                                        >
                                            {record.isBanned ? "Unban" : "Ban"}
                                        </Button>
                                        {record.role === "user" && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={actionMutation.isPending}
                                                onClick={() =>
                                                    actionMutation.mutate({
                                                        recordId: record._id,
                                                        kind: "promote",
                                                    })
                                                }
                                            >
                                                Promote to Seller
                                            </Button>
                                        )}
                                        {record.role === "seller" && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={actionMutation.isPending}
                                                onClick={() =>
                                                    actionMutation.mutate({
                                                        recordId: record._id,
                                                        kind:
                                                            record.sellerStatus === "suspended"
                                                                ? "unsuspend"
                                                                : "suspend",
                                                    })
                                                }
                                            >
                                                {record.sellerStatus === "suspended"
                                                    ? "Unsuspend"
                                                    : "Suspend"}
                                            </Button>
                                        )}
                                    </>
                                )}
                                {section === "sellers" &&
                                    record.status === "pending" && (
                                    <>
                                        <Button
                                            size="sm"
                                            disabled={
                                                actionMutation.isPending ||
                                                !record.nidOrDocument
                                            }
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: "approved",
                                                })
                                            }
                                        >
                                            {record.nidOrDocument
                                                ? "Approve"
                                                : "Document Required"}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: "rejected",
                                                })
                                            }
                                        >
                                            Reject
                                        </Button>
                                    </>
                                )}
                                {section === "sellers" && record.status !== "pending" && (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record.userId || record._id,
                                                    kind:
                                                        record.sellerStatus === "suspended"
                                                            ? "unsuspend"
                                                            : "suspend",
                                                })
                                            }
                                        >
                                            {record.sellerStatus === "suspended"
                                                ? "Unsuspend Seller"
                                                : "Suspend Seller"}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={async () => {
                                                if (!record.userId) return;
                                                try {
                                                    const details = await bffGet<{
                                                        listings: unknown[];
                                                        sales: unknown[];
                                                    }>(`/admin/sellers/${record.userId}/details`);
                                                    toast.info(
                                                        `${details.listings.length} listings · ${details.sales.length} sales`,
                                                    );
                                                } catch (error) {
                                                    toast.error(
                                                        error instanceof Error
                                                            ? error.message
                                                            : "Could not load seller activity.",
                                                    );
                                                }
                                            }}
                                        >
                                            View Listings & Sales
                                        </Button>
                                    </>
                                )}
                                {section === "categories" && (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionMutation.isPending}
                                            onClick={() => {
                                                setEditingCategoryId(record._id);
                                                setCategoryName(record.name || "");
                                                setCategoryDescription(record.description || "");
                                                setCategoryImage(record.image || "");
                                            }}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: record.isActive
                                                        ? "deactivate"
                                                        : "activate",
                                                })
                                            }
                                        >
                                            {record.isActive ? "Deactivate" : "Activate"}
                                        </Button>
                                        <DialogPrimitive.Root>
                                            <DialogPrimitive.Trigger
                                                render={
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        disabled={deleteCategoryMutation.isPending}
                                                    >
                                                        Delete
                                                    </Button>
                                                }
                                            />
                                            <DialogPrimitive.Portal>
                                                <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/30" />
                                                <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-90 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-xl">
                                                    <h2 className="font-display text-xl font-semibold">
                                                        Delete {record.name}?
                                                    </h2>
                                                    <p className="mt-2 text-sm text-muted-foreground">
                                                        Categories with listings cannot be deleted.
                                                    </p>
                                                    <div className="mt-6 flex justify-end gap-2">
                                                        <DialogPrimitive.Close
                                                            render={<Button variant="outline">Cancel</Button>}
                                                        />
                                                        <DialogPrimitive.Close
                                                            render={
                                                                <Button
                                                                    variant="destructive"
                                                                    disabled={deleteCategoryMutation.isPending}
                                                                    onClick={() =>
                                                                        deleteCategoryMutation.mutate(record._id)
                                                                    }
                                                                >
                                                                    Delete
                                                                </Button>
                                                            }
                                                        />
                                                    </div>
                                                </DialogPrimitive.Popup>
                                            </DialogPrimitive.Portal>
                                        </DialogPrimitive.Root>
                                    </>
                                )}
                                {section === "orders" &&
                                    record.paymentStatus === "paid" &&
                                    record.status !== "refunded" && (
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            disabled={actionMutation.isPending}
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: "refund",
                                                })
                                            }
                                        >
                                            Refund
                                        </Button>
                                    )}
                                {section === "listings" && (
                                    <>
                                        {record.status === "pending" && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    disabled={actionMutation.isPending}
                                                    onClick={() =>
                                                        actionMutation.mutate({
                                                            recordId: record._id,
                                                            kind: "approved",
                                                        })
                                                    }
                                                >
                                                    Approve
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={actionMutation.isPending}
                                                    onClick={() =>
                                                        actionMutation.mutate({
                                                            recordId: record._id,
                                                            kind: "rejected",
                                                        })
                                                    }
                                                >
                                                    Reject
                                                </Button>
                                            </>
                                        )}
                                        {(record.status === "approved" ||
                                            record.isFeatured) && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={actionMutation.isPending}
                                                onClick={() =>
                                                    actionMutation.mutate({
                                                        recordId: record._id,
                                                        kind: record.isFeatured
                                                            ? "unfeature"
                                                            : "feature",
                                                    })
                                                }
                                            >
                                                {record.isFeatured ? "Unfeature" : "Feature"}
                                            </Button>
                                        )}
                                    </>
                                )}
                                {section === "reviews" && (
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        disabled={actionMutation.isPending}
                                        onClick={() =>
                                            actionMutation.mutate({
                                                recordId: record._id,
                                                kind: "delete",
                                            })
                                        }
                                    >
                                        Remove
                                    </Button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                    No records found.
                </div>
            )}
        </main>
    );
}
