"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
            <main className="mx-auto max-w-2xl space-y-6 p-6">
                <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
                <Skeleton className="h-40 w-full" />
            </main>
        );
    }

    if (applicationQuery.isError) {
        return (
            <main className="mx-auto max-w-2xl space-y-6 p-6">
                <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
                <p className="rounded-xl border border-destructive/20 p-5 text-sm text-destructive">
                    Could not load your seller application.
                </p>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-2xl space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
            {application && application.status !== "rejected" ? (
                <div className="rounded-xl border border-border bg-card p-5">
                    <p className="text-sm text-muted-foreground">Application status</p>
                    <p className="mt-1 font-display text-xl font-medium capitalize">
                        {application.status}
                    </p>
                    <p className="mt-3 text-sm">{application.businessName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {application.businessDescription}
                    </p>
                    {application.nidOrDocument ? (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Identity document submitted securely.
                        </p>
                    ) : application.status === "pending" ? (
                        <div className="mt-4 space-y-3">
                            <p className="text-sm text-destructive">
                                Upload an identity document before your application can be approved.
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
                                    attachDocumentMutation.mutate(documentReference)
                                }
                            >
                                {attachDocumentMutation.isPending
                                    ? "Attaching..."
                                    : "Attach Document"}
                            </Button>
                        </div>
                    ) : null}
                </div>
            ) : (
                <>
                    {application?.status === "rejected" && (
                        <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                            Your previous application was rejected. Update your
                            details and submit a new application.
                        </p>
                    )}
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            submitMutation.mutate();
                        }}
                        className="space-y-4 rounded-xl border border-border bg-card p-5"
                    >
                        <Input
                            value={businessName ?? application?.businessName ?? ""}
                            onChange={(event) => setBusinessName(event.target.value)}
                            placeholder="Business name"
                            aria-label="Business name"
                        />
                        <Textarea
                            value={businessDescription ?? application?.businessDescription ?? ""}
                            onChange={(event) =>
                                setBusinessDescription(event.target.value)
                            }
                            placeholder="Tell us about your business"
                            aria-label="Business description"
                            className="min-h-28"
                        />
                        <IdentityDocumentUploader
                            onUploaded={setDocumentReference}
                        />
                        <Button
                            type="submit"
                            disabled={
                                submitMutation.isPending ||
                                !documentReference ||
                                !(businessName ?? application?.businessName ?? "").trim() ||
                                !(businessDescription ?? application?.businessDescription ?? "").trim()
                            }
                        >
                            Submit Application
                        </Button>
                    </form>
                </>
            )}
        </main>
    );
}
