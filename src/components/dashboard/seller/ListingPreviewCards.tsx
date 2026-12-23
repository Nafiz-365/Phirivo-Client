"use client";

import Link from "next/link";
import {
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    Circle,
    Eye,
    Image as ImageIcon,
    Info,
    ListChecks,
    MapPin,
    ShieldCheck,
} from "lucide-react";
import { CONDITION_OPTIONS, type ListingCondition } from "@/components/dashboard/seller/ListingFormFields";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/profile";
import { cn } from "@/lib/utils";

export interface ListingChecklistItem {
    label: string;
    done: boolean;
}

export function ListingBuyerPreviewCard({
    title,
    price,
    condition,
    location,
    categoryName,
    image,
}: {
    title: string;
    price: number;
    condition: ListingCondition;
    location: string;
    categoryName: string;
    image?: string;
}) {
    const conditionLabel =
        CONDITION_OPTIONS.find((option) => option.value === condition)?.label ||
        condition.replace("-", " ");
    const hasTitle = title.trim().length > 0;
    const hasPrice = Number.isFinite(price) && price > 0;
    const hasLocation = location.trim().length > 0;

    return (
        <Card className="rounded-2xl shadow-xs">
            <CardHeader>
                <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Eye aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <CardTitle className="font-display text-base">
                            Buyer preview
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-xs leading-5">
                            How your listing card can look in the marketplace.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                        {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={image}
                                alt="Listing cover preview"
                                loading="lazy"
                                decoding="async"
                                className="size-full object-cover"
                            />
                        ) : (
                            <div className="grid size-full place-items-center bg-muted/50 text-muted-foreground">
                                <div className="flex flex-col items-center gap-2 text-center">
                                    <ImageIcon
                                        aria-hidden="true"
                                        className="size-7"
                                    />
                                    <span className="text-xs font-medium">
                                        Cover photo preview
                                    </span>
                                </div>
                            </div>
                        )}
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-semibold text-foreground shadow-xs backdrop-blur-sm">
                            {conditionLabel}
                        </span>
                    </div>
                    <div className="p-3">
                        <p
                            className={cn(
                                "truncate text-[10px] font-semibold uppercase tracking-wide",
                                categoryName
                                    ? "text-primary"
                                    : "text-muted-foreground",
                            )}
                        >
                            {categoryName || "Category"}
                        </p>
                        <h3
                            className={cn(
                                "mt-1 line-clamp-2 min-h-10 font-display text-sm font-semibold leading-snug",
                                hasTitle
                                    ? "text-foreground"
                                    : "text-muted-foreground",
                            )}
                        >
                            {hasTitle ? title.trim() : "Your listing title"}
                        </h3>
                        <div className="mt-3 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        "truncate font-display text-base font-bold tabular-nums",
                                        hasPrice
                                            ? "text-primary"
                                            : "text-muted-foreground",
                                    )}
                                >
                                    {formatBdt(hasPrice ? price : 0)}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                                    <MapPin
                                        aria-hidden="true"
                                        className="size-3 shrink-0"
                                    />
                                    <span className="truncate">
                                        {hasLocation
                                            ? location.trim()
                                            : "Location"}
                                    </span>
                                </p>
                            </div>
                            <span
                                aria-hidden="true"
                                className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
                            >
                                <ArrowUpRight className="size-3.5" />
                            </span>
                        </div>
                    </div>
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
                    <Info
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0"
                    />
                    Preview only. Listings appear publicly after admin review.
                </p>
            </CardContent>
        </Card>
    );
}

export function ListingReadinessCard({
    items,
    completed,
    title = "Ready to submit",
    description = "Complete each section before publishing.",
    progressLabel = "Listing checklist",
    progressAriaLabel = "Listing readiness",
}: {
    items: ListingChecklistItem[];
    completed: number;
    title?: string;
    description?: string;
    progressLabel?: string;
    progressAriaLabel?: string;
}) {
    const total = items.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
        <Card className="rounded-2xl shadow-xs">
            <CardHeader>
                <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <ListChecks aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <CardTitle className="font-display text-base">
                            {title}
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-xs leading-5">
                            {description}
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            {progressLabel}
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-foreground">
                            {completed}/{total} ready
                        </p>
                    </div>
                    <div
                        role="progressbar"
                        aria-label={progressAriaLabel}
                        aria-valuemin={0}
                        aria-valuemax={total}
                        aria-valuenow={completed}
                        aria-valuetext={`${completed} of ${total} sections ready`}
                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                    >
                        <div
                            className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
                <ul className="space-y-2.5">
                    {items.map((item) => (
                        <li
                            key={item.label}
                            className="flex items-start gap-2.5 text-sm"
                        >
                            {item.done ? (
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                />
                            ) : (
                                <Circle
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-muted-foreground/50"
                                />
                            )}
                            <span
                                className={cn(
                                    "leading-5",
                                    item.done
                                        ? "font-medium text-foreground"
                                        : "text-muted-foreground",
                                )}
                            >
                                {item.label}
                            </span>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}

export function ListingReviewNoteCard() {
    return (
        <Card className="rounded-2xl bg-primary/5 shadow-xs ring-primary/15">
            <CardContent className="space-y-3">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <ShieldCheck aria-hidden="true" className="size-5" />
                </span>
                <div>
                    <h2 className="font-display text-base font-semibold">
                        Reviewed before going live
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        An admin checks every new listing. Track its status
                        anytime in My listings.
                    </p>
                </div>
                <Link
                    href="/dashboard/seller/listings"
                    className="inline-flex items-center gap-1 rounded-md text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                    View my listings
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
            </CardContent>
        </Card>
    );
}
