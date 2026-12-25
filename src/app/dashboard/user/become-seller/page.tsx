"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "motion/react";
import {
    AlertTriangle,
    ArrowRight,
    Check,
    CheckCircle2,
    Clock,
    Loader2,
    RefreshCw,
    Send,
    ShieldCheck,
    Store,
    Upload,
    X,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { IdentityDocumentUploader } from "@/components/common/IdentityDocumentUploader";
import { useAuth } from "@/context/AuthContext";
import { bffGet, bffPatch, bffPost } from "@/lib/server-api";
import { cn } from "@/lib/utils";

interface Application {
    status: "pending" | "approved" | "rejected";
    businessName: string;
    businessDescription: string;
    nidOrDocument?: string;
    createdAt?: string;
    reviewedAt?: string | null;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SELLER_STEPS = [
    {
        title: "Submit your details",
        description: "Share your business name and what you plan to sell.",
    },
    {
        title: "Verify your identity",
        description:
            "Upload a government ID or business document for admin review.",
    },
    {
        title: "Get reviewed",
        description:
            "An admin reviews your application, usually within 24 hours.",
    },
];

function formatDate(dateStr?: string | null) {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function getStepState(index: number, status: Application["status"]) {
    if (status === "approved") return "done" as const;
    if (index === 0) return "done" as const;
    if (status === "pending") {
        return index === 1 ? ("active" as const) : ("upcoming" as const);
    }
    return index === 1 ? ("done" as const) : ("error" as const);
}

function ApplicationStepper({ status }: { status: Application["status"] }) {
    const steps = [
        {
            label: "Submitted",
            description: "Business details received",
        },
        {
            label: "Admin review",
            description:
                status === "pending" ? "In progress" : "Review complete",
        },
        {
            label: "Decision",
            description:
                status === "approved"
                    ? "Approved"
                    : status === "rejected"
                      ? "Changes needed"
                      : "Awaiting review",
        },
    ];

    return (
        <ol className="grid gap-2 sm:grid-cols-3">
            {steps.map((step, index) => {
                const state = getStepState(index, status);
                const stateClass =
                    state === "done"
                        ? "border-primary/20 bg-primary/5"
                        : state === "active"
                          ? "border-accent/40 bg-accent/10"
                          : state === "error"
                            ? "border-destructive/30 bg-destructive/5"
                            : "border-border bg-muted/30";
                const iconClass =
                    state === "done"
                        ? "bg-primary text-primary-foreground"
                        : state === "active"
                          ? "bg-accent/20 text-accent-foreground"
                          : state === "error"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-muted text-muted-foreground";

                return (
                    <li
                        key={step.label}
                        aria-current={state === "active" ? "step" : undefined}
                        className={cn(
                            "flex items-center gap-2.5 rounded-xl border p-3",
                            stateClass,
                        )}
                    >
                        <span
                            className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                                iconClass,
                            )}
                        >
                            {state === "done" ? (
                                <Check aria-hidden="true" className="size-3.5" />
                            ) : state === "active" ? (
                                <Clock aria-hidden="true" className="size-3.5" />
                            ) : state === "error" ? (
                                <X aria-hidden="true" className="size-3.5" />
                            ) : (
                                index + 1
                            )}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                                {step.label}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                {step.description}
                            </p>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

function SellerInfoSidebar() {
    return (
        <aside className="space-y-4">
            <Card className="rounded-2xl shadow-xs">
                <CardHeader>
                    <CardTitle className="font-display text-base">
                        How it works
                    </CardTitle>
                    <CardDescription>
                        Three steps to open your store.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ol className="space-y-4">
                        {SELLER_STEPS.map((step, index) => (
                            <li key={step.title} className="flex gap-3">
                                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                    {index + 1}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        {step.title}
                                    </p>
                                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                        {step.description}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </CardContent>
            </Card>

            <Card className="rounded-2xl bg-primary/5 shadow-xs ring-primary/15">
                <CardContent className="space-y-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                        <ShieldCheck aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                        <h2 className="font-display text-base font-semibold">
                            Your document stays private
                        </h2>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            Identity documents are stored securely and visible
                            only to administrators for verification.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </aside>
    );
}

export default function BecomeSellerPage() {
    const queryClient = useQueryClient();
    const { refreshSession } = useAuth();
    const [businessName, setBusinessName] = useState<string>();
    const [businessDescription, setBusinessDescription] = useState<string>();
    const [documentReference, setDocumentReference] = useState("");
    const applicationQuery = useQuery({
        queryKey: ["seller-applications", "me"],
        queryFn: () =>
            bffGet<{ application: Application | null }>(
                "/seller-applications/me",
            ),
    });
    const submitMutation = useMutation({
        mutationFn: () =>
            bffPost("/seller-applications", {
                businessName:
                    businessName ??
                    applicationQuery.data?.application?.businessName ??
                    "",
                businessDescription:
                    businessDescription ??
                    applicationQuery.data?.application?.businessDescription ??
                    "",
                nidOrDocument: documentReference,
            }),
        onSuccess: async () => {
            toast.success("Seller application submitted.");
            await refreshSession();
            void queryClient.invalidateQueries({
                queryKey: ["seller-applications", "me"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });
    const attachDocumentMutation = useMutation({
        mutationFn: (reference: string) =>
            bffPatch("/seller-applications/me/document", {
                nidOrDocument: reference,
            }),
        onSuccess: () => {
            toast.success("Identity document attached to your application.");
            setDocumentReference("");
            void queryClient.invalidateQueries({
                queryKey: ["seller-applications", "me"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const application = applicationQuery.data?.application;
    const currentBusinessName =
        businessName ?? application?.businessName ?? "";
    const currentBusinessDescription =
        businessDescription ?? application?.businessDescription ?? "";
    const canSubmit =
        Boolean(documentReference) &&
        currentBusinessName.trim().length > 0 &&
        currentBusinessDescription.trim().length > 0;

    const pageHeader = (
        <DashboardPageHeader
            eyebrow="Seller account"
            title="Become a Seller"
            description="Tell us about your business and verify your identity to start selling on Phirivo."
        />
    );

    let content: ReactNode;

    if (applicationQuery.isLoading) {
        content = (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
                <div
                    role="status"
                    aria-live="polite"
                    aria-busy="true"
                    className="min-w-0"
                >
                    <span className="sr-only">
                        Loading your seller application...
                    </span>
                    <Card
                        aria-hidden="true"
                        className="rounded-2xl shadow-xs"
                    >
                        <CardHeader>
                            <div className="flex items-start gap-3">
                                <Skeleton className="size-11 shrink-0 rounded-xl" />
                                <div className="space-y-2">
                                    <Skeleton className="h-5 w-44" />
                                    <Skeleton className="h-4 w-72 max-w-full" />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-28" />
                                <Skeleton className="h-10 w-full rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-36" />
                                <Skeleton className="h-28 w-full rounded-xl" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-32 w-full rounded-xl" />
                            </div>
                            <div className="flex justify-end border-t border-border/70 pt-5">
                                <Skeleton className="h-10 w-44 rounded-xl" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <SellerInfoSidebar />
            </div>
        );
    } else if (applicationQuery.isError) {
        content = (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
                <Card className="min-w-0 rounded-2xl border-destructive/25 bg-destructive/5">
                    <CardContent className="flex flex-col items-center py-8 text-center sm:py-10">
                        <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                            <AlertTriangle
                                aria-hidden="true"
                                className="size-5"
                            />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-semibold">
                            Could not load your seller application
                        </h2>
                        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                            Check your connection and try again.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            className="mt-5 h-10 rounded-xl"
                            disabled={applicationQuery.isFetching}
                            onClick={() => void applicationQuery.refetch()}
                        >
                            <RefreshCw
                                aria-hidden="true"
                                className={cn(
                                    "size-4",
                                    applicationQuery.isFetching &&
                                        "animate-spin",
                                )}
                            />
                            Try again
                        </Button>
                    </CardContent>
                </Card>
                <SellerInfoSidebar />
            </div>
        );
    } else {
        const showStatus =
            application && application.status !== "rejected";

        if (showStatus && application) {
            const isApproved = application.status === "approved";
            const statusMeta = isApproved
                ? {
                      icon: CheckCircle2,
                      label: "Approved",
                      title: "You're approved to sell",
                      description:
                          "Your seller account is active. Manage listings, orders, and sales from your seller dashboard.",
                      badgeClass:
                          "border-primary/25 bg-primary/10 text-primary",
                      iconClass: "bg-primary/10 text-primary",
                  }
                : {
                      icon: Clock,
                      label: "Pending review",
                      title: "Application under review",
                      description:
                          "An admin is reviewing your details. You'll gain seller access once approved.",
                      badgeClass:
                          "border-accent/40 bg-accent/10 text-accent-foreground",
                      iconClass: "bg-accent/15 text-accent-foreground",
                  };
            const StatusIcon = statusMeta.icon;

            content = (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: EASE_OUT }}
                        className="min-w-0"
                    >
                        <Card className="rounded-2xl shadow-xs">
                            <CardHeader>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span
                                            className={cn(
                                                "grid size-11 shrink-0 place-items-center rounded-xl",
                                                statusMeta.iconClass,
                                            )}
                                        >
                                            <StatusIcon
                                                aria-hidden="true"
                                                className="size-5"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <CardTitle className="font-display text-xl sm:text-2xl">
                                                {statusMeta.title}
                                            </CardTitle>
                                            <CardDescription className="mt-1">
                                                {statusMeta.description}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            "h-6 gap-1.5 px-2.5 normal-case tracking-normal",
                                            statusMeta.badgeClass,
                                        )}
                                    >
                                        <StatusIcon aria-hidden="true" />
                                        {statusMeta.label}
                                    </Badge>
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-5">
                                <ApplicationStepper status={application.status} />

                                <dl className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 sm:col-span-2">
                                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            Business name
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium">
                                            {application.businessName}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 sm:col-span-2">
                                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            Business description
                                        </dt>
                                        <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                                            {application.businessDescription}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            Submitted
                                        </dt>
                                        <dd className="mt-1 text-sm">
                                            {formatDate(application.createdAt)}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            Reviewed
                                        </dt>
                                        <dd className="mt-1 text-sm">
                                            {formatDate(application.reviewedAt)}
                                        </dd>
                                    </div>
                                </dl>

                                {application.nidOrDocument ? (
                                    <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                            <ShieldCheck
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold">
                                                Identity document submitted
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Stored securely and visible only
                                                to administrators.
                                            </p>
                                        </div>
                                        <CheckCircle2
                                            aria-hidden="true"
                                            className="ml-auto size-4 shrink-0 text-primary"
                                        />
                                    </div>
                                ) : application.status === "pending" ? (
                                    <div className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4">
                                        <div className="flex items-start gap-3">
                                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent-foreground">
                                                <AlertTriangle
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold">
                                                    Identity document needed
                                                </p>
                                                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                                    Upload a document so an admin
                                                    can finish reviewing your
                                                    application.
                                                </p>
                                            </div>
                                        </div>
                                        <IdentityDocumentUploader
                                            onUploaded={setDocumentReference}
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-9 rounded-xl"
                                            disabled={
                                                attachDocumentMutation.isPending ||
                                                !documentReference
                                            }
                                            onClick={() =>
                                                attachDocumentMutation.mutate(
                                                    documentReference,
                                                )
                                            }
                                        >
                                            {attachDocumentMutation.isPending ? (
                                                <Loader2
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Upload
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {attachDocumentMutation.isPending
                                                ? "Attaching..."
                                                : "Attach document"}
                                        </Button>
                                    </div>
                                ) : null}

                                <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="max-w-md text-xs leading-5 text-muted-foreground">
                                        {isApproved
                                            ? "Start listing items or view your seller dashboard."
                                            : "You can safely leave this page. Your status updates once an admin reviews it."}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-10 rounded-xl"
                                            disabled={
                                                applicationQuery.isFetching
                                            }
                                            onClick={() =>
                                                void applicationQuery.refetch()
                                            }
                                        >
                                            <RefreshCw
                                                aria-hidden="true"
                                                className={cn(
                                                    "size-4",
                                                    applicationQuery.isFetching &&
                                                        "animate-spin",
                                                )}
                                            />
                                            Refresh status
                                        </Button>
                                        {isApproved && (
                                            <Button
                                                nativeButton={false}
                                                size="sm"
                                                className="h-10 rounded-xl"
                                                render={
                                                    <Link href="/dashboard/seller" />
                                                }
                                            >
                                                Seller dashboard
                                                <ArrowRight aria-hidden="true" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.3,
                            delay: 0.05,
                            ease: EASE_OUT,
                        }}
                        className="min-w-0"
                    >
                        <SellerInfoSidebar />
                    </motion.div>
                </div>
            );
        } else {
            content = (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)]">
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: EASE_OUT }}
                        className="min-w-0"
                    >
                        <Card className="rounded-2xl shadow-xs">
                            <CardHeader>
                                <div className="flex items-start gap-3">
                                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <Store
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <div className="min-w-0">
                                        <CardTitle className="font-display text-xl">
                                            {application?.status === "rejected"
                                                ? "Update your application"
                                                : "Seller application"}
                                        </CardTitle>
                                        <CardDescription className="mt-1">
                                            Tell buyers about your business and
                                            verify your identity. All fields
                                            are required.
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {application?.status === "rejected" && (
                                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                                            <XCircle
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-destructive">
                                                Previous application was
                                                rejected
                                            </p>
                                            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                                Update your details below and
                                                upload your identity document
                                                again before resubmitting.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        submitMutation.mutate();
                                    }}
                                    className="space-y-6"
                                >
                                    <section className="space-y-4">
                                        <div className="flex items-center gap-2">
                                            <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                1
                                            </span>
                                            <h2 className="font-display text-sm font-semibold">
                                                Business details
                                            </h2>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="business-name"
                                                className="flex items-center gap-1 text-sm font-medium"
                                            >
                                                Business name
                                                <span
                                                    aria-hidden="true"
                                                    className="text-destructive"
                                                >
                                                    *
                                                </span>
                                            </label>
                                            <Input
                                                id="business-name"
                                                value={currentBusinessName}
                                                onChange={(event) =>
                                                    setBusinessName(
                                                        event.target.value,
                                                    )
                                                }
                                                required
                                                autoComplete="organization"
                                                placeholder="e.g. Dhaka Electronics"
                                                className="h-10 rounded-xl"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <label
                                                    htmlFor="business-description"
                                                    className="flex items-center gap-1 text-sm font-medium"
                                                >
                                                    Business description
                                                    <span
                                                        aria-hidden="true"
                                                        className="text-destructive"
                                                    >
                                                        *
                                                    </span>
                                                </label>
                                                <span className="text-[11px] tabular-nums text-muted-foreground">
                                                    {
                                                        currentBusinessDescription.length
                                                    }{" "}
                                                    characters
                                                </span>
                                            </div>
                                            <Textarea
                                                id="business-description"
                                                value={
                                                    currentBusinessDescription
                                                }
                                                onChange={(event) =>
                                                    setBusinessDescription(
                                                        event.target.value,
                                                    )
                                                }
                                                required
                                                placeholder="What do you sell? Describe your products, sourcing, and what makes your store unique."
                                                className="min-h-32 rounded-xl"
                                            />
                                            <p className="text-xs leading-5 text-muted-foreground">
                                                This helps admins understand
                                                your store before approving your
                                                application.
                                            </p>
                                        </div>
                                    </section>

                                    <section className="space-y-3 border-t border-border/70 pt-5">
                                        <div className="flex items-center gap-2">
                                            <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                2
                                            </span>
                                            <h2 className="font-display text-sm font-semibold">
                                                Identity verification
                                            </h2>
                                        </div>
                                        <p className="text-xs leading-5 text-muted-foreground">
                                            Upload a government-issued ID or
                                            business document so an admin can
                                            verify you.
                                        </p>
                                        <IdentityDocumentUploader
                                            onUploaded={setDocumentReference}
                                        />
                                    </section>

                                    <div className="flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                        <p className="max-w-sm text-xs leading-5 text-muted-foreground">
                                            {canSubmit
                                                ? "Your details go to an admin for review. You'll be notified once a decision is made."
                                                : "Complete all required fields and upload your identity document to submit."}
                                        </p>
                                        <Button
                                            type="submit"
                                            className="h-10 rounded-xl sm:min-w-44"
                                            disabled={
                                                !canSubmit ||
                                                submitMutation.isPending
                                            }
                                        >
                                            {submitMutation.isPending ? (
                                                <Loader2
                                                    aria-hidden="true"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Send
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            )}
                                            {submitMutation.isPending
                                                ? "Submitting..."
                                                : application?.status ===
                                                    "rejected"
                                                  ? "Resubmit application"
                                                  : "Submit application"}
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.3,
                            delay: 0.05,
                            ease: EASE_OUT,
                        }}
                        className="min-w-0"
                    >
                        <SellerInfoSidebar />
                    </motion.div>
                </div>
            );
        }
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                {pageHeader}
                {content}
            </main>
        </MotionConfig>
    );
}
