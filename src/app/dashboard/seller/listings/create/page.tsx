"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Info,
    Loader2,
    PackagePlus,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import {
    LISTING_EASE_OUT,
    LISTING_FIELD_ELEMENT_IDS,
    ListingFormFields,
    parseListingPrice,
    validateListingForm,
    type ListingFormValues,
} from "@/components/dashboard/seller/ListingFormFields";
import {
    ListingBuyerPreviewCard,
    ListingReadinessCard,
    ListingReviewNoteCard,
    type ListingChecklistItem,
} from "@/components/dashboard/seller/ListingPreviewCards";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ListingCreateInput } from "@/lib/schemas/listing";
import { bffPost, fetchCategories } from "@/lib/server-api";
import { cn } from "@/lib/utils";

const INITIAL_FORM: ListingFormValues = {
    title: "",
    description: "",
    images: [],
    price: "",
    categoryId: "",
    condition: "used",
    location: "",
};

export default function CreateListingPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [form, setForm] = useState<ListingFormValues>(INITIAL_FORM);
    const [showErrors, setShowErrors] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    const createMutation = useMutation({
        mutationFn: (body: ListingCreateInput) =>
            bffPost<{ listing: { _id: string } }>("/listings", body),
        onSuccess: () => {
            toast.success("Listing submitted for admin review.");
            void queryClient.invalidateQueries({
                queryKey: ["listings", "mine"],
            });
            void queryClient.invalidateQueries({
                queryKey: ["dashboard", "seller", "stats"],
            });
            router.replace("/dashboard/seller/listings");
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const priceValue = parseListingPrice(form.price);
    const validation = useMemo(() => validateListingForm(form), [form]);

    const categories = categoriesQuery.data ?? [];
    const selectedCategory = categories.find(
        (category) => category._id === form.categoryId,
    );

    const visibleErrors = showErrors ? validation.fieldErrors : {};

    const isValid = validation.isValid;
    const isSubmitting = createMutation.isPending;
    const isBusy = isSubmitting || isUploading;

    const checklist: ListingChecklistItem[] = [
        {
            label: "Title, category, and condition",
            done:
                form.title.trim().length >= 3 &&
                Boolean(form.categoryId) &&
                Boolean(form.condition),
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
        form.title.length > 0 ||
        form.description.length > 0 ||
        form.images.length > 0 ||
        form.price.length > 0 ||
        form.categoryId.length > 0 ||
        form.condition !== INITIAL_FORM.condition ||
        form.location.length > 0;

    const actionStatus = isSubmitting
        ? {
              icon: Loader2,
              spin: true,
              iconClass: "text-primary",
              textClass: "text-muted-foreground",
              text: "Submitting listing for review...",
          }
        : isUploading
          ? {
                icon: Loader2,
                spin: true,
                iconClass: "text-primary",
                textClass: "text-muted-foreground",
                text: "Uploading photos. Please wait...",
            }
          : showErrors && !isValid
            ? {
                  icon: AlertTriangle,
                  spin: false,
                  iconClass: "text-destructive",
                  textClass: "text-destructive",
                  text: "Fix the highlighted fields to continue.",
              }
            : isValid
              ? {
                    icon: CheckCircle2,
                    spin: false,
                    iconClass: "text-primary",
                    textClass: "text-muted-foreground",
                    text: "Ready to submit for admin review.",
                }
              : isDirty
                ? {
                      icon: AlertCircle,
                      spin: false,
                      iconClass: "text-muted-foreground",
                      textClass: "text-muted-foreground",
                      text: "Complete all sections to submit your listing.",
                  }
                : {
                      icon: Info,
                      spin: false,
                      iconClass: "text-muted-foreground",
                      textClass: "text-muted-foreground",
                      text: "Fill in the sections below to submit your listing.",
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
        if (isBusy) return;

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

        createMutation.mutate(validation.data);
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Seller listing"
                    title="Create Listing"
                    description="Add clear details and photos. Your listing goes live after admin review."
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
                        <ListingFormFields
                            form={form}
                            errors={visibleErrors}
                            onFieldChange={updateField}
                            categoriesQuery={categoriesQuery}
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
                                            className="h-10 rounded-xl sm:min-w-48"
                                            disabled={isBusy}
                                        >
                                            {isSubmitting ? (
                                                <Loader2
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <PackagePlus
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {isSubmitting
                                                ? "Submitting..."
                                                : "Submit for review"}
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
                                categoryName={selectedCategory?.name ?? ""}
                                image={form.images[0]}
                            />
                            <ListingReadinessCard
                                items={checklist}
                                completed={completedChecklist}
                            />
                            <ListingReviewNoteCard />
                        </motion.div>
                    </aside>
                </form>
            </main>
        </MotionConfig>
    );
}
