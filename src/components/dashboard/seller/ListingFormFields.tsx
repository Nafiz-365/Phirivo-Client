"use client";

import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
    AlertCircle,
    AlertTriangle,
    Banknote,
    Check,
    ChevronDown,
    FileText,
    Image as ImageIcon,
    MapPin,
    RefreshCw,
    Sparkles,
    Tag,
    type LucideIcon,
} from "lucide-react";
import { ListingPhotoManager } from "@/components/dashboard/seller/ListingPhotoManager";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ApiCategory } from "@/lib/server-api";
import {
    listingCreateSchema,
    type ListingCreateInput,
} from "@/lib/schemas/listing";
import { cn } from "@/lib/utils";

export type ListingCondition = ListingCreateInput["condition"];
export type ListingField = keyof ListingCreateInput;
export type ListingFormValues = Omit<ListingCreateInput, "price"> & {
    price: string;
};
export type ListingFieldErrors = Partial<Record<ListingField, string>>;
export type ListingCategoryOption = Pick<ApiCategory, "_id" | "name">;

export interface ListingFormValidation {
    fieldErrors: ListingFieldErrors;
    isValid: boolean;
    data: ListingCreateInput | null;
    firstField?: ListingField;
    firstMessage: string;
}

export const LISTING_EASE_OUT: [number, number, number, number] = [
    0.22, 1, 0.36, 1,
];

export const CONDITION_OPTIONS: Array<{
    value: ListingCondition;
    label: string;
    description: string;
}> = [
    {
        value: "new",
        label: "New",
        description: "Unused, sealed, or never opened.",
    },
    {
        value: "like-new",
        label: "Like new",
        description: "Barely used with no visible wear.",
    },
    {
        value: "used",
        label: "Used",
        description: "Normal signs of use. Works as expected.",
    },
    {
        value: "refurbished",
        label: "Refurbished",
        description: "Restored and inspected for resale.",
    },
];

const FIELD_FOCUS_ORDER: ListingField[] = [
    "title",
    "categoryId",
    "condition",
    "description",
    "price",
    "location",
    "images",
];

export const LISTING_FIELD_ELEMENT_IDS: Record<ListingField, string> = {
    title: "listing-title",
    categoryId: "listing-category",
    condition: "listing-condition-new",
    description: "listing-description",
    price: "listing-price",
    location: "listing-location",
    images: "listing-photo-input",
};

export function parseListingPrice(value: string) {
    const trimmed = value.trim();
    return trimmed === "" ? Number.NaN : Number(trimmed);
}

function describedBy(...values: Array<string | false | null | undefined>) {
    return values.filter(Boolean).join(" ") || undefined;
}

export function isListingCategoryInactive(
    categoryId: string,
    categories: ListingCategoryOption[] | undefined,
    state: { isLoading: boolean; isError: boolean },
) {
    if (!categoryId || state.isLoading || state.isError) return false;
    return !(categories ?? []).some((category) => category._id === categoryId);
}

export function validateListingForm(
    form: ListingFormValues,
    options?: { categoryError?: string },
): ListingFormValidation {
    const parsed = listingCreateSchema.safeParse({
        ...form,
        price: parseListingPrice(form.price),
    });

    const fieldErrors: ListingFieldErrors = {};
    if (!parsed.success) {
        for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (
                typeof field !== "string" ||
                !(field in LISTING_FIELD_ELEMENT_IDS) ||
                fieldErrors[field as ListingField]
            ) {
                continue;
            }
            fieldErrors[field as ListingField] =
                field === "price" && form.price.trim() === ""
                    ? "Enter a price greater than zero."
                    : issue.message;
        }
    }

    if (options?.categoryError) {
        fieldErrors.categoryId = options.categoryError;
    }

    const firstField = FIELD_FOCUS_ORDER.find(
        (field) => fieldErrors[field],
    );
    const isValid = parsed.success && !options?.categoryError;

    return {
        fieldErrors,
        isValid,
        data: isValid && parsed.success ? parsed.data : null,
        firstField,
        firstMessage:
            (firstField && fieldErrors[firstField]) ||
            (!parsed.success ? parsed.error.issues[0]?.message : undefined) ||
            "Invalid listing.",
    };
}

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return (
        <p
            id={id}
            role="alert"
            className="flex items-start gap-1.5 text-xs font-medium text-destructive"
        >
            <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0"
            />
            <span>{message}</span>
        </p>
    );
}

function FormSection({
    step,
    icon: Icon,
    title,
    description,
    children,
}: {
    step: number;
    icon: LucideIcon;
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <Card className="rounded-2xl shadow-xs">
            <CardHeader>
                <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                            Step {step}
                        </p>
                        <CardTitle className="mt-0.5 font-display text-lg">
                            {title}
                        </CardTitle>
                        {description && (
                            <CardDescription className="mt-0.5 text-xs leading-5">
                                {description}
                            </CardDescription>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-5">{children}</CardContent>
        </Card>
    );
}

export function ListingFormFields({
    form,
    errors,
    onFieldChange,
    categoriesQuery,
    currentCategoryName,
    categoryInactive = false,
    onUploadingChange,
}: {
    form: ListingFormValues;
    errors: ListingFieldErrors;
    onFieldChange: <K extends keyof ListingFormValues>(
        name: K,
        value: ListingFormValues[K],
    ) => void;
    categoriesQuery: UseQueryResult<ApiCategory[], Error>;
    currentCategoryName?: string;
    categoryInactive?: boolean;
    onUploadingChange: (uploading: boolean) => void;
}) {
    const titleError = errors.title;
    const categoryError = errors.categoryId;
    const conditionError = errors.condition;
    const descriptionError = errors.description;
    const priceError = errors.price;
    const locationError = errors.location;
    const imagesError = errors.images;

    const categories = categoriesQuery.data ?? [];
    const selectedCategory = categories.find(
        (category) => category._id === form.categoryId,
    );
    const categoryUnavailable =
        categoriesQuery.isLoading || categoriesQuery.isError;
    const fallbackCategoryLabel = categoryInactive
        ? `${currentCategoryName || "Current category"} (inactive)`
        : currentCategoryName || "Current category";

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: 0.3,
                    delay: 0.04,
                    ease: LISTING_EASE_OUT,
                }}
                className="min-w-0"
            >
                <FormSection
                    step={1}
                    icon={Tag}
                    title="Listing details"
                    description="Give buyers a clear name, category, and condition."
                >
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label
                                htmlFor="listing-title"
                                className="text-sm font-medium text-foreground"
                            >
                                Title
                                <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-destructive"
                                >
                                    *
                                </span>
                            </label>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                                {form.title.length}/120
                            </span>
                        </div>
                        <Input
                            id="listing-title"
                            type="text"
                            value={form.title}
                            onChange={(event) =>
                                onFieldChange("title", event.target.value)
                            }
                            placeholder="e.g. Canon EOS 1500D with 18-55mm lens"
                            maxLength={120}
                            required
                            autoComplete="off"
                            aria-invalid={Boolean(titleError)}
                            aria-describedby={describedBy(
                                "listing-title-hint",
                                titleError && "listing-title-error",
                            )}
                            className="h-11 rounded-xl bg-background"
                        />
                        <p
                            id="listing-title-hint"
                            className="text-xs leading-5 text-muted-foreground"
                        >
                            Use a specific name buyers would search for.
                            Minimum 3 characters.
                        </p>
                        <FieldError
                            id="listing-title-error"
                            message={titleError}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="listing-category"
                            className="text-sm font-medium text-foreground"
                        >
                            Category
                            <span
                                aria-hidden="true"
                                className="ml-0.5 text-destructive"
                            >
                                *
                            </span>
                        </label>
                        <div className="relative">
                            <select
                                id="listing-category"
                                value={form.categoryId}
                                onChange={(event) =>
                                    onFieldChange(
                                        "categoryId",
                                        event.target.value,
                                    )
                                }
                                disabled={
                                    categoryUnavailable ||
                                    categories.length === 0
                                }
                                required
                                aria-busy={categoriesQuery.isLoading}
                                aria-invalid={Boolean(categoryError)}
                                aria-describedby={describedBy(
                                    "listing-category-hint",
                                    categoriesQuery.isError &&
                                        "listing-category-status",
                                    categoryError &&
                                        "listing-category-error",
                                )}
                                className="h-11 w-full appearance-none rounded-xl border border-input bg-background pl-3 pr-10 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
                            >
                                <option value="">
                                    {categoriesQuery.isLoading
                                        ? "Loading categories..."
                                        : categoriesQuery.isError
                                          ? "Categories unavailable"
                                          : categories.length === 0
                                            ? "No categories available"
                                            : "Select a category"}
                                </option>
                                {form.categoryId && !selectedCategory && (
                                    <option value={form.categoryId}>
                                        {fallbackCategoryLabel}
                                    </option>
                                )}
                                {categories.map((category) => (
                                    <option
                                        key={category._id}
                                        value={category._id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                aria-hidden="true"
                                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                        </div>
                        {categoriesQuery.isError ? (
                            <div
                                id="listing-category-status"
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-destructive/5 px-3 py-2 text-xs text-destructive ring-1 ring-destructive/15"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0"
                                    />
                                    Could not load categories.
                                </span>
                                <button
                                    type="button"
                                    disabled={categoriesQuery.isFetching}
                                    onClick={() =>
                                        void categoriesQuery.refetch()
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-md font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-60"
                                >
                                    <RefreshCw
                                        aria-hidden="true"
                                        className={cn(
                                            "size-3",
                                            categoriesQuery.isFetching &&
                                                "animate-spin",
                                        )}
                                    />
                                    Retry
                                </button>
                            </div>
                        ) : !categoriesQuery.isLoading &&
                          categories.length === 0 ? (
                            <p
                                id="listing-category-status"
                                className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
                            >
                                No categories are available right now. Try
                                again later.
                            </p>
                        ) : null}
                        <p
                            id="listing-category-hint"
                            className="text-xs leading-5 text-muted-foreground"
                        >
                            Choose the closest category so buyers can find your
                            listing.
                        </p>
                        <FieldError
                            id="listing-category-error"
                            message={categoryError}
                        />
                    </div>

                    <fieldset
                        aria-describedby={describedBy(
                            conditionError && "listing-condition-error",
                        )}
                    >
                        <legend className="text-sm font-medium text-foreground">
                            Condition
                            <span
                                aria-hidden="true"
                                className="ml-0.5 text-destructive"
                            >
                                *
                            </span>
                        </legend>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            {CONDITION_OPTIONS.map((option) => {
                                const selected =
                                    form.condition === option.value;
                                return (
                                    <label
                                        key={option.value}
                                        className={cn(
                                            "relative flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30",
                                            selected
                                                ? "border-primary/40 bg-primary/5 ring-1 ring-primary/10"
                                                : "border-border bg-background hover:border-primary/25 hover:bg-muted/30",
                                        )}
                                    >
                                        <input
                                            id={`listing-condition-${option.value}`}
                                            type="radio"
                                            name="condition"
                                            value={option.value}
                                            checked={selected}
                                            onChange={() =>
                                                onFieldChange(
                                                    "condition",
                                                    option.value,
                                                )
                                            }
                                            className="sr-only"
                                        />
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                                                selected
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-input bg-background",
                                            )}
                                        >
                                            {selected && (
                                                <Check
                                                    aria-hidden="true"
                                                    className="size-2.5"
                                                    strokeWidth={3}
                                                />
                                            )}
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-sm font-medium">
                                                {option.label}
                                            </span>
                                            <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
                                                {option.description}
                                            </span>
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        <FieldError
                            id="listing-condition-error"
                            message={conditionError}
                        />
                    </fieldset>
                </FormSection>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: 0.3,
                    delay: 0.08,
                    ease: LISTING_EASE_OUT,
                }}
                className="min-w-0"
            >
                <FormSection
                    step={2}
                    icon={FileText}
                    title="Description"
                    description="Help buyers understand exactly what they are getting."
                >
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label
                                htmlFor="listing-description"
                                className="text-sm font-medium text-foreground"
                            >
                                Description
                                <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-destructive"
                                >
                                    *
                                </span>
                            </label>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                                {form.description.length}/5000
                            </span>
                        </div>
                        <Textarea
                            id="listing-description"
                            value={form.description}
                            onChange={(event) =>
                                onFieldChange(
                                    "description",
                                    event.target.value,
                                )
                            }
                            placeholder="Describe the item's condition, key features, what's included, and any flaws."
                            maxLength={5000}
                            rows={7}
                            required
                            aria-invalid={Boolean(descriptionError)}
                            aria-describedby={describedBy(
                                "listing-description-hint",
                                descriptionError &&
                                    "listing-description-error",
                            )}
                            className="min-h-40 rounded-xl bg-background"
                        />
                        <p
                            id="listing-description-hint"
                            className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground"
                        >
                            <Sparkles
                                aria-hidden="true"
                                className="mt-0.5 size-3.5 shrink-0 text-primary"
                            />
                            Mention condition, key features, what&apos;s
                            included, and any flaws. Minimum 20 characters.
                        </p>
                        <FieldError
                            id="listing-description-error"
                            message={descriptionError}
                        />
                    </div>
                </FormSection>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: 0.3,
                    delay: 0.12,
                    ease: LISTING_EASE_OUT,
                }}
                className="min-w-0"
            >
                <FormSection
                    step={3}
                    icon={Banknote}
                    title="Price & location"
                    description="Set your asking price and where buyers can find the item."
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="listing-price"
                                className="text-sm font-medium text-foreground"
                            >
                                Price (BDT)
                                <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-destructive"
                                >
                                    *
                                </span>
                            </label>
                            <div className="relative">
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground"
                                >
                                    BDT
                                </span>
                                <Input
                                    id="listing-price"
                                    type="number"
                                    inputMode="decimal"
                                    min="1"
                                    step="any"
                                    value={form.price}
                                    onChange={(event) =>
                                        onFieldChange(
                                            "price",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="0"
                                    required
                                    aria-invalid={Boolean(priceError)}
                                    aria-describedby={describedBy(
                                        "listing-price-hint",
                                        priceError && "listing-price-error",
                                    )}
                                    className="h-11 rounded-xl bg-background pl-12 tabular-nums"
                                />
                            </div>
                            <p
                                id="listing-price-hint"
                                className="text-xs leading-5 text-muted-foreground"
                            >
                                Enter the full asking price in Bangladeshi Taka.
                            </p>
                            <FieldError
                                id="listing-price-error"
                                message={priceError}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="listing-location"
                                className="text-sm font-medium text-foreground"
                            >
                                Location
                                <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-destructive"
                                >
                                    *
                                </span>
                            </label>
                            <div className="relative">
                                <MapPin
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                                <Input
                                    id="listing-location"
                                    type="text"
                                    value={form.location}
                                    onChange={(event) =>
                                        onFieldChange(
                                            "location",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="e.g. Dhanmondi, Dhaka"
                                    maxLength={120}
                                    required
                                    autoComplete="off"
                                    aria-invalid={Boolean(locationError)}
                                    aria-describedby={describedBy(
                                        "listing-location-hint",
                                        locationError &&
                                            "listing-location-error",
                                    )}
                                    className="h-11 rounded-xl bg-background pl-9"
                                />
                            </div>
                            <p
                                id="listing-location-hint"
                                className="text-xs leading-5 text-muted-foreground"
                            >
                                Area or city where the item is available.
                            </p>
                            <FieldError
                                id="listing-location-error"
                                message={locationError}
                            />
                        </div>
                    </div>
                </FormSection>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: 0.3,
                    delay: 0.16,
                    ease: LISTING_EASE_OUT,
                }}
                className="min-w-0"
            >
                <FormSection
                    step={4}
                    icon={ImageIcon}
                    title="Photos"
                    description="Add clear photos. The first image becomes your cover."
                >
                    <ListingPhotoManager
                        images={form.images}
                        onChange={(images) => onFieldChange("images", images)}
                        onUploadingChange={onUploadingChange}
                        maxImages={10}
                        error={imagesError}
                        errorId="listing-images-error"
                        inputId="listing-photo-input"
                    />
                </FormSection>
            </motion.div>
        </>
    );
}
