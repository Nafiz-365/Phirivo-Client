"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { bffDelete, bffGet, bffPatch } from "@/lib/server-api";

interface NamedRecord {
    _id: string;
    name?: string;
    email?: string;
    title?: string;
    status?: string;
    isBanned?: boolean;
    role?: string;
    sellerStatus?: string;
    amount?: number;
    transactionId?: string;
    paymentStatus?: string;
    isFeatured?: boolean;
    rating?: number;
    comment?: string;
    image?: string;
    businessName?: string;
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

    const endpoint =
        section === "sellers"
            ? "/seller-applications"
            : section === "transactions"
              ? "/admin/payments"
              : section === "reviews"
                ? "/admin/reviews"
                : `/admin/${section}`;

    const sectionQuery = useQuery({
        queryKey: ["admin", section],
        queryFn: async () => {
            if (section === "sellers") {
                return bffGet<{ applications: NamedRecord[] }>(endpoint);
            }
            if (section === "users") {
                return bffGet<{ users: NamedRecord[] }>(endpoint);
            }
            if (section === "listings") {
                return bffGet<{ listings: NamedRecord[] }>(endpoint);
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
            if (section === "users" && action.kind === "seller") {
                return bffPatch("/admin/users/" + action.recordId, {
                    role: "seller",
                    sellerStatus: "approved",
                });
            }
            if (section === "sellers") {
                return bffPatch("/seller-applications/" + action.recordId, {
                    status: action.kind,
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
            return bffPatch("/admin/" + section + "/" + action.recordId, {});
        },
        onSuccess: () => {
            toast.success("Admin action completed.");
            void queryClient.invalidateQueries({ queryKey: ["admin", section] });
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
                                <p className="truncate font-display font-bold">
                                    {record.title ||
                                        record.name ||
                                        record.businessName ||
                                        record.email ||
                                        record.transactionId ||
                                        record._id}
                                </p>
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
                                    {record.amount !== undefined && (
                                        <span>{record.amount.toLocaleString("en-BD")} BDT</span>
                                    )}
                                    {record.rating !== undefined && (
                                        <span>{record.rating}/5</span>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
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
                                        {record.role !== "seller" && (
                                            <Button
                                                size="sm"
                                                disabled={actionMutation.isPending}
                                                onClick={() =>
                                                    actionMutation.mutate({
                                                        recordId: record._id,
                                                        kind: "seller",
                                                    })
                                                }
                                            >
                                                Promote
                                            </Button>
                                        )}
                                    </>
                                )}
                                {section === "sellers" && (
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
                                {section === "listings" && (
                                    <>
                                        {record.status === "pending" && (
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    actionMutation.mutate({
                                                        recordId: record._id,
                                                        kind: "approved",
                                                    })
                                                }
                                            >
                                                Approve
                                            </Button>
                                        )}
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                actionMutation.mutate({
                                                    recordId: record._id,
                                                    kind: record.isFeatured ? "unfeature" : "feature",
                                                })
                                            }
                                        >
                                            {record.isFeatured ? "Unfeature" : "Feature"}
                                        </Button>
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
