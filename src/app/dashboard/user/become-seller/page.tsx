"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { bffGet, bffPatch, bffPost } from "@/lib/server-api";
import { IdentityDocumentUploader } from "@/components/common/IdentityDocumentUploader";

interface Application {
    status: "pending" | "approved" | "rejected";
    businessName: string;
    businessDescription: string;
    nidOrDocument?: string;
}

export default function BecomeSellerPage() {
    const queryClient = useQueryClient();
    const [businessName, setBusinessName] = useState<string>();
    const [businessDescription, setBusinessDescription] = useState<string>();
    const [documentReference, setDocumentReference] = useState("");
    const applicationQuery = useQuery({
        queryKey: ["seller-applications", "me"],
        queryFn: () => bffGet<{ application: Application | null }>("/seller-applications/me"),
    });
    const submitMutation = useMutation({
        mutationFn: () =>
            bffPost("/seller-applications", {
                businessName: businessName ?? applicationQuery.data?.application?.businessName ?? "",
                businessDescription:
                    businessDescription ??
                    applicationQuery.data?.application?.businessDescription ??
                    "",
                nidOrDocument: documentReference,
            }),
        onSuccess: () => {
            toast.success("Seller application submitted.");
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
            void queryClient.invalidateQueries({
                queryKey: ["seller-applications", "me"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const application = applicationQuery.data?.application;
    if (applicationQuery.isLoading) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
                <Skeleton className="h-40 w-full" />
            </main>
        );
    }

    if (applicationQuery.isError) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
                <p className="rounded-xl border border-destructive/20 p-5 text-sm text-destructive">
                    Could not load your seller application.
                </p>
            </main>
        );
    }

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Seller account</p>
                <h1 className="font-display text-3xl font-bold">
                    Become a Seller
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                    Tell us about your business and upload your identity
                    document for admin review.
                </p>
            </div>
            {application && application.status !== "rejected" ? (
                <Card className="max-w-3xl rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-xl">
                            Application status
                        </CardTitle>
                        <CardDescription>
                            Your application is stored securely for review.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Badge
                            variant={
                                application.status === "approved"
                                    ? "secondary"
                                    : "outline"
                            }
                            className="capitalize"
                        >
                            {application.status}
                        </Badge>
                        <p className="mt-4 font-medium">
                            {application.businessName}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {application.businessDescription}
                        </p>
                        {application.nidOrDocument ? (
                            <p className="mt-4 text-sm text-muted-foreground">
                                Identity document submitted securely.
                            </p>
                        ) : application.status === "pending" ? (
                            <div className="mt-5 space-y-3 border-t border-border pt-5">
                                <p className="text-sm text-destructive">
                                    Upload an identity document before your
                                    application can be approved.
                                </p>
                                <IdentityDocumentUploader
                                    onUploaded={setDocumentReference}
                                />
                                <Button
                                    type="button"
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
                                    {attachDocumentMutation.isPending
                                        ? "Attaching..."
                                        : "Attach Document"}
                                </Button>
                            </div>
                        ) : null}
                    </CardContent>
                </Card>
            ) : (
                <>
                    {application?.status === "rejected" && (
                        <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                            Your previous application was rejected. Update your
                            details and submit a new application.
                        </p>
                    )}
                    <Card className="max-w-3xl rounded-xl">
                        <CardHeader>
                            <CardTitle className="font-display text-xl">
                                Seller application
                            </CardTitle>
                            <CardDescription>
                                All fields are required for admin review.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    submitMutation.mutate();
                                }}
                                className="space-y-5"
                            >
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="business-name"
                                        className="text-sm font-medium"
                                    >
                                        Business name
                                    </label>
                                    <Input
                                        id="business-name"
                                        value={
                                            businessName ??
                                            application?.businessName ??
                                            ""
                                        }
                                        onChange={(event) =>
                                            setBusinessName(event.target.value)
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="business-description"
                                        className="text-sm font-medium"
                                    >
                                        Business description
                                    </label>
                                    <Textarea
                                        id="business-description"
                                        value={
                                            businessDescription ??
                                            application?.businessDescription ??
                                            ""
                                        }
                                        onChange={(event) =>
                                            setBusinessDescription(
                                                event.target.value,
                                            )
                                        }
                                        className="min-h-28"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <IdentityDocumentUploader
                                        onUploaded={setDocumentReference}
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        disabled={
                                            submitMutation.isPending ||
                                            !documentReference ||
                                            !(
                                                businessName ??
                                                application?.businessName ??
                                                ""
                                            ).trim() ||
                                            !(
                                                businessDescription ??
                                                application?.businessDescription ??
                                                ""
                                            ).trim()
                                        }
                                    >
                                        {submitMutation.isPending
                                            ? "Submitting..."
                                            : "Submit Application"}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </>
            )}
        </main>
    );
}
