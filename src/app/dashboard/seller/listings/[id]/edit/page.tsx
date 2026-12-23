"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
    useMutation,
    useQuery,
    useQueryClient,
    type UseQueryResult,
} from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    Eye,
    ExternalLink,
    Info,
    Loader2,
    Lock,
    RefreshCw,
    Save,
    ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
    LISTING_EASE_OUT,
    LISTING_FIELD_ELEMENT_IDS,
    ListingFormFields,
    isListingCategoryInactive,
    parseListingPrice,
    validateListingForm,
    type ListingFieldErrors,
    type ListingFormValues,
} from "@/components/dashboard/seller/ListingFormFields";
import {
    ListingBuyerPreviewCard,
    ListingReadinessCard,
    type ListingChecklistItem,
} from "@/components/dashboard/seller/ListingPreviewCards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Listing } from "@/lib/listings";
import type { ListingCreateInput } from "@/lib/schemas/listing";
import {
    bffGet,
    bffPatch,
    fetchCategories,
    type ApiCategory,
} from "@/lib/server-api";
import { cn } from "@/lib/utils";

const HEADER_DESCRIPTION = "Update details and photos. Saved changes update your listing.";

interface EditStatusMeta {
    label: string;
    badgeClass: string;
    hint: string;
    hintClass: string;
}

const EDIT_STATUS_META: Record<Listing["status"], EditStatusMeta> = {
    approved: {
        label: "Live",
        badgeClass: "border-primary/25 bg-primary/5 text-primary",
        hint: "Visible to buyers in the marketplace. Saved changes go live immediately.",
        hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
    },
    active: {
        label: "Active",
        badgeClass: "border-primary/25 bg-primary/5 text-primary",
        hint: "Visible to buyers in the marketplace. Saved changes go live immediately.",
        hintClass: "bg-primary/5 text-primary ring-1 ring-primary/10",
    },
    pending: {
        label: "In review",
        badgeClass: "border-accent/40 bg-accent/10 text-accent-foreground",
        hint: "Awaiting admin review. You can still update the details.",
        hintClass:
            "bg-accent/10 text-accent-foreground ring-1 ring-accent/20",
    },
    rejected: {
        label: "Needs changes",
        badgeClass:
            "border-destructive/25 bg-destructive/10 text-destructive",
        hint: "Rejected by an admin. Review the details and update the listing.",
        hintClass:
            "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
    },
    sold: {
        label: "Sold",
        badgeClass: "border-border bg-muted text-muted-foreground",
        hint: "Marked as sold. This listing is hidden from buyers.",
        hintClass: "bg-muted/60 text-muted-foreground ring-1 ring-border",
    },
};

function formatListingDate(dateStr?: string) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function listingToFormValues(listing: Listing): ListingFormValues {
    return {
        title: listing.title ?? "",
        description: listing.description ?? "",
        images: Array.isArray(listing.images) ? [...listing.images] : [],
        price: Number.isFinite(listing.price) ? String(listing.price) : "",
        categoryId: String(listing.categoryId ?? ""),
        condition: listing.condition ?? "used",
        location: listing.location ?? "",
    };
}

function ListingStatusCard({ listing }: { listing: Listing }) {
    const meta = EDIT_STATUS_META[listing.status] ?? EDIT_STATUS_META.pending;
    const views = Number(listing.views) || 0;
    const canViewPublic = listing.status === "approved";

    return (
        <Card className="rounded-2xl shadow-xs">
            <CardHeader>
                <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <ShieldCheck aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <CardTitle className="font-display text-base">
                            Listing status
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-xs leading-5">
                            Visibility and recent activity for this listing.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                        variant="outline"
                        className={cn(
                            "h-6 rounded-full px-2.5",
                            meta.badgeClass,
                        )}
                    >
                        {meta.label}
                    </Badge>
                    {listing.isFeatured && (
                        <Badge
                            variant="secondary"
                            className="h-6 rounded-full px-2.5"
                        >
                            Featured
                        </Badge>
                    )}
                </div>
                <p
                    className={cn(
                        "rounded-lg px-2.5 py-2 text-[11px] font-medium leading-5",
                        meta.hintClass,
                    )}
                >
                    {meta.hint}
                </p>
                <dl className="grid gap-2.5 border-t border-border/70 pt-3 text-xs">
                    <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Eye aria-hidden="true" className="size-3.5" />
                            Views
                        </dt>
                        <dd className="font-semibold tabular-nums text-foreground">
                            {views}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <CalendarDays
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Last updated
                        </dt>
                        <dd className="font-medium text-foreground">
                            {formatListingDate(
                                listing.updatedAt || listing.createdAt,
                            )}
                        </dd>
                    </div>
                </dl>
                {canViewPublic && (
                    <Link
                        href={`/listings/${listing._id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-md text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                        View public listing
                        <ExternalLink
                            aria-hidden="true"
                            className="size-3.5"
                        />
                    </Link>
                )}
            </CardContent>
        </Card>
    );
}

function EditListingSkeleton() {
    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <div
                    role="status"
                    aria-live="polite"
                    aria-busy="true"
                    className="space-y-6"
                >
                    <span className="sr-only">Loading listing...</span>
                    <div aria-hidden="true" className="space-y-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div className="space-y-2">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-8 w-52" />
                                <Skeleton className="h-4 w-80 max-w-full" />
                            </div>
                            <Skeleton className="h-10 w-32 rounded-xl" />
                        </div>

                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,0.9fr)] lg:items-start">
                            <div className="min-w-0 space-y-4">
                                {Array.from({ length: 4 }).map(
                                    (_, index) => (
                                        <Card
                                            key={index}
                                            className="rounded-2xl shadow-xs"
                                        >
                                            <CardHeader>
                                                <div className="flex items-start gap-3">
                                                    <Skeleton className="size-10 shrink-0 rounded-xl" />
                                                    <div className="min-w-0 flex-1 space-y-2">
                                                        <Skeleton className="h-3 w-14" />
                                                        <Skeleton className="h-5 w-40" />
                                                        <Skeleton className="h-3 w-64 max-w-full" />
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent className="space-y-3">
                                                <Skeleton className="h-11 w-full rounded-xl" />
                                                <Skeleton
                                                    className={cn(
                                                        "w-full rounded-xl",
                                                        index === 1
                                                            ? "h-40"
                                                            : "h-11",
                                                    )}
                                                />
                                                {index === 0 && (
                                                    <Skeleton className="h-11 w-2/3 rounded-xl" />
                                                )}
                                            </CardContent>
                                        </Card>
                                    ),
                                )}
                            </div>

                            <aside className="min-w-0 space-y-4">
                                <Card className="rounded-2xl shadow-xs">
                                    <CardHeader>
                                        <div className="flex items-start gap-3">
                                            <Skeleton className="size-9 shrink-0 rounded-xl" />
                                            <div className="space-y-2">
                                                <Skeleton className="h-4 w-28" />
                                                <Skeleton className="h-3 w-44" />
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
                                        <Skeleton className="h-3 w-20" />
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-5 w-28" />
                                    </CardContent>
                                </Card>
                                <Card className="rounded-2xl shadow-xs">
                                    <CardContent className="space-y-3 p-4">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-1.5 w-full rounded-full" />
                                        <Skeleton className="h-4 w-full" />
                                        <Skeleton className="h-4 w-5/6" />
                                        <Skeleton className="h-4 w-4/6" />
                                    </CardContent>
                                </Card>
                            </aside>
                        </div>
                    </div>
                </div>
            </main>
        </MotionConfig>
    );
}

function EditListingErrorState({
    message,
    retrying,
    onRetry,
}: {
    message: string;
    retrying: boolean;
    onRetry: () => void;
}) {
    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller listing"
                    title="Edit Listing"
                    description={HEADER_DESCRIPTION}
                >
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <ArrowLeft aria-hidden="true" />
                        My listings
                    </Button>
                </DashboardPageHeader>

                <Card className="rounded-2xl border-destructive/25 bg-destructive/5 shadow-xs">
                    <CardContent className="flex flex-col items-center py-10 text-center sm:py-12">
                        <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                            <AlertTriangle
                                aria-hidden="true"
                                className="size-5"
                            />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-semibold">
                            Could not load this listing
                        </h2>
                        <p className="mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
                            {message ||
                                "Check your connection and try again."}
                        </p>
                        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                            <Button
                                type="button"
                                variant="accent"
                                size="sm"
                                className="h-10 rounded-xl"
                                disabled={retrying}
                                onClick={onRetry}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4",
                                        retrying && "animate-spin",
                                    )}
                                />
                                {retrying ? "Retrying..." : "Try again"}
                            </Button>
                            <Button
                                nativeButton={false}
                                variant="outline"
                                size="sm"
                                className="h-10 rounded-xl"
                                render={
                                    <Link href="/dashboard/seller/listings" />
                                }
                            >
                                <ArrowLeft aria-hidden="true" />
                                My listings
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </MotionConfig>
    );
}

function SoldListingState({ listing }: { listing: Listing }) {
    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller listing"
                    title="Edit Listing"
                    description="Sold listings can no longer be edited."
                >
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <ArrowLeft aria-hidden="true" />
                        My listings
                    </Button>
                </DashboardPageHeader>

                <Card className="rounded-2xl shadow-xs">
                    <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
                        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                            <Lock aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 className="font-display text-lg font-semibold">
                                Sold listings are locked
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                                <span className="font-medium text-foreground">
                                    {listing.title?.trim() || "This listing"}
                                </span>{" "}
                                is marked as sold and cannot be edited. Create
                                a new listing if you want to sell a similar
                                item.
                            </p>
                        </div>
                        <Button
                            nativeButton={false}
                            variant="outline"
                            size="sm"
                            className="h-10 shrink-0 rounded-xl"
                            render={
                                <Link href="/dashboard/seller/listings/create" />
                            }
                        >
                            Create listing
                            <ArrowRight aria-hidden="true" />
                        </Button>
                    </CardContent>
                </Card>
            </main>
        </MotionConfig>
    );
}

export default function EditListingPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;

    const listingQuery = useQuery({
        queryKey: ["listings", "mine", id],
        queryFn: () => bffGet<{ listing: Listing }>(`/listings/mine/${id}`),
        enabled: Boolean(id),
        refetchOnWindowFocus: false,
    });

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    if (listingQuery.isLoading) {
        return <EditListingSkeleton />;
    }

    if (listingQuery.isError || !listingQuery.data?.listing) {
        return (
            <EditListingErrorState
                message={
                    listingQuery.error instanceof Error
                        ? listingQuery.error.message
                        : "Check your connection and try again."
                }
                retrying={listingQuery.isFetching}
                onRetry={() => void listingQuery.refetch()}
            />
        );
    }

    const listing = listingQuery.data.listing;
    if (listing.status === "sold") {
        return <SoldListingState listing={listing} />;
    }

    return (
        <EditListingForm
            key={id}
            listing={listing}
            id={id}
            categoriesQuery={categoriesQuery}
        />
    );
}

function EditListingForm({
    listing,
    id,
    categoriesQuery,
}: {
    listing: Listing;
    id: string;
    categoriesQuery: UseQueryResult<ApiCategory[], Error>;
}) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [initialForm] = useState<ListingFormValues>(() =>
        listingToFormValues(listing),
    );
    const [form, setForm] = useState<ListingFormValues>(initialForm);
    const [showErrors, setShowErrors] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const updateMutation = useMutation({
        mutationFn: (body: ListingCreateInput) =>
            bffPatch<{ listing: Listing }>(`/listings/${id}`, body),
        onSuccess: (data) => {
            toast.success("Listing updated.");
            if (data?.listing) {
                queryClient.setQueryData(["listings", "mine", id], data);
            }
            void queryClient.invalidateQueries({ queryKey: ["listings"] });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "seller", "stats"],
            });
            router.replace("/dashboard/seller/listings");
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const priceValue = parseListingPrice(form.price);
    const categories = categoriesQuery.data ?? [];
    const selectedCategory = categories.find(
        (category) => category._id === form.categoryId,
    );
    const categoryInactive = isListingCategoryInactive(
        form.categoryId,
        categoriesQuery.data,
        categoriesQuery,
    );
    const validation = useMemo(
        () =>
            validateListingForm(form, {
                categoryError: categoryInactive
                    ? "This category is no longer active. Choose another active category."
                    : undefined,
            }),
        [categoryInactive, form],
    );

    const visibleErrors: ListingFieldErrors = showErrors
        ? validation.fieldErrors
        : categoryInactive && validation.fieldErrors.categoryId
          ? { categoryId: validation.fieldErrors.categoryId }
          : {};

    const isValid = validation.isValid;
    const isSubmitting = updateMutation.isPending;
    const isBusy = isSubmitting || isUploading;

    const checklist: ListingChecklistItem[] = [
        {
            label: "Title, category, and condition",
            done:
                form.title.trim().length >= 3 &&
                Boolean(form.categoryId) &&
                Boolean(form.condition) &&
                !categoryInactive,
        },
        {
            label: "Description with at least 20 characters",
            done: form.description.trim().length >= 20,
        },
        {
            label: "At least one listing photo",
            done: form.images.length > 0,
        },
        {
            label: "Price and location",
            done:
                Number.isFinite(priceValue) &&
                priceValue > 0 &&
                form.location.trim().length >= 2,
        },
    ];
    const completedChecklist = checklist.filter((item) => item.done).length;
    const isDirty =
        form.title !== initialForm.title ||
        form.description !== initialForm.description ||
        form.price !== initialForm.price ||
        form.categoryId !== initialForm.categoryId ||
        form.condition !== initialForm.condition ||
        form.location !== initialForm.location ||
        form.images.length !== initialForm.images.length ||
        form.images.some(
            (image, index) => image !== initialForm.images[index],
        );

    useEffect(() => {
        if (!isDirty || isSubmitting) return;

        function handleBeforeUnload(event: BeforeUnloadEvent) {
            event.preventDefault();
            event.returnValue = "";
        }

        window.addEventListener("beforeunload", handleBeforeUnload);
        return () =>
            window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isDirty, isSubmitting]);

    const actionStatus = isSubmitting
        ? {
              icon: Loader2,
              spin: true,
              iconClass: "text-primary",
              textClass: "text-muted-foreground",
              text: "Saving changes...",
          }
        : isUploading
          ? {
                icon: Loader2,
                spin: true,
                iconClass: "text-primary",
                textClass: "text-muted-foreground",
                text: "Uploading photos. Please wait...",
            }
          : !isDirty
            ? {
                  icon: Info,
                  spin: false,
                  iconClass: "text-muted-foreground",
                  textClass: "text-muted-foreground",
                  text: "No changes yet. Update any section to save.",
              }
            : showErrors && !isValid
              ? {
                    icon: AlertTriangle,
                    spin: false,
                    iconClass: "text-destructive",
                    textClass: "text-destructive",
                    text: "Fix the highlighted fields to save your changes.",
                }
              : !isValid
                ? {
                      icon: AlertCircle,
                      spin: false,
                      iconClass: "text-muted-foreground",
                      textClass: "text-muted-foreground",
                      text: "Complete all sections to save your changes.",
                  }
                : {
                      icon: CheckCircle2,
                      spin: false,
                      iconClass: "text-primary",
                      textClass: "text-muted-foreground",
                      text: "Ready to save your changes.",
                  };
    const ActionStatusIcon = actionStatus.icon;

    function updateField<K extends keyof ListingFormValues>(
        name: K,
        value: ListingFormValues[K],
    ) {
        setForm((current) => ({ ...current, [name]: value }));
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isBusy || !isDirty) return;

        setShowErrors(true);
        if (!validation.isValid || !validation.data) {
            toast.error(validation.firstMessage);
            if (validation.firstField) {
                const elementId =
                    LISTING_FIELD_ELEMENT_IDS[validation.firstField];
                requestAnimationFrame(() => {
                    document.getElementById(elementId)?.focus();
                });
            }
            return;
        }

        updateMutation.mutate(validation.data);
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller listing"
                    title="Edit Listing"
                    description={
                        listing.status === "rejected"
                            ? "Update the details that need changes. Your listing stays hidden until admin approval."
                            : HEADER_DESCRIPTION
                    }
                >
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <ArrowLeft aria-hidden="true" />
                        My listings
                    </Button>
                </DashboardPageHeader>

                <form
                    onSubmit={submit}
                    noValidate
                    className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,0.9fr)] lg:items-start"
                >
                    <div className="min-w-0 space-y-4">
                        {listing.status === "rejected" && (
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: 0.02,
                                    ease: LISTING_EASE_OUT,
                                }}
                                role="status"
                                className="flex items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4"
                            >
                                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-foreground">
                                        This listing needs changes
                                    </p>
                                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                        An admin rejected this listing. Update
                                        the details below and save your
                                        changes. It stays hidden until an admin
                                        approves it.
                                    </p>
                                </div>
                            </motion.div>
                        )}

                        <ListingFormFields
                            form={form}
                            errors={visibleErrors}
                            onFieldChange={updateField}
                            categoriesQuery={categoriesQuery}
                            currentCategoryName={listing.category?.name}
                            categoryInactive={categoryInactive}
                            onUploadingChange={setIsUploading}
                        />

                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.2,
                                ease: LISTING_EASE_OUT,
                            }}
                            className="min-w-0"
                        >
                            <Card className="rounded-2xl shadow-xs">
                                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <p
                                        aria-live="polite"
                                        className={cn(
                                            "flex items-start gap-2 text-xs leading-5",
                                            actionStatus.textClass,
                                        )}
                                    >
                                        <ActionStatusIcon
                                            aria-hidden="true"
                                            className={cn(
                                                "mt-0.5 size-3.5 shrink-0",
                                                actionStatus.iconClass,
                                                actionStatus.spin &&
                                                    "animate-spin",
                                            )}
                                        />
                                        <span>{actionStatus.text}</span>
                                    </p>
                                    <div className="flex flex-wrap gap-2 sm:justify-end">
                                        <Button
                                            nativeButton={false}
                                            variant="outline"
                                            size="sm"
                                            className="h-10 rounded-xl"
                                            render={
                                                <Link href="/dashboard/seller/listings" />
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            variant="accent"
                                            className="h-10 rounded-xl sm:min-w-44"
                                            disabled={isBusy || !isDirty}
                                        >
                                            {isSubmitting ? (
                                                <Loader2
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Save
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {isSubmitting
                                                ? "Saving..."
                                                : "Save changes"}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    <aside className="min-w-0 lg:sticky lg:top-20">
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.3,
                                delay: 0.14,
                                ease: LISTING_EASE_OUT,
                            }}
                            className="space-y-4"
                        >
                            <ListingBuyerPreviewCard
                                title={form.title}
                                price={priceValue}
                                condition={form.condition}
                                location={form.location}
                                categoryName={
                                    selectedCategory?.name ??
                                    listing.category?.name ??
                                    ""
                                }
                                image={form.images[0]}
                            />
                            <ListingReadinessCard
                                items={checklist}
                                completed={completedChecklist}
                                title="Ready to save"
                                description="Complete each section before saving your changes."
                                progressLabel="Listing checklist"
                                progressAriaLabel="Edit readiness"
                            />
                            <ListingStatusCard listing={listing} />
                        </motion.div>
                    </aside>
                </form>
            </main>
        </MotionConfig>
    );
}
