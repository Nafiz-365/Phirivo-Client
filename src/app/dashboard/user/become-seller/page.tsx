"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bffGet, bffPost } from "@/lib/server-api";

interface Application {
    status: string;
    businessName: string;
    businessDescription: string;
}

export default function BecomeSellerPage() {
    const queryClient = useQueryClient();
    const [businessName, setBusinessName] = useState("");
    const [businessDescription, setBusinessDescription] = useState("");
    const applicationQuery = useQuery({
        queryKey: ["seller-applications", "me"],
        queryFn: () => bffGet<{ application: Application | null }>("/seller-applications/me"),
    });
    const submitMutation = useMutation({
        mutationFn: () =>
            bffPost("/seller-applications", {
                businessName,
                businessDescription,
                nidOrDocument: "",
            }),
        onSuccess: () => {
            toast.success("Seller application submitted.");
            void queryClient.invalidateQueries({
                queryKey: ["seller-applications", "me"],
            });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const application = applicationQuery.data?.application;
    return (
        <main className="mx-auto max-w-2xl space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">Become a Seller</h1>
            {application ? (
                <div className="rounded-xl border border-border bg-card p-5">
                    <p className="text-sm text-muted-foreground">Application status</p>
                    <p className="mt-1 font-display text-xl font-bold capitalize">
                        {application.status}
                    </p>
                    <p className="mt-3 text-sm">{application.businessName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {application.businessDescription}
                    </p>
                </div>
            ) : (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        submitMutation.mutate();
                    }}
                    className="space-y-4 rounded-xl border border-border bg-card p-5"
                >
                    <Input
                        value={businessName}
                        onChange={(event) => setBusinessName(event.target.value)}
                        placeholder="Business name"
                        aria-label="Business name"
                    />
                    <Textarea
                        value={businessDescription}
                        onChange={(event) => setBusinessDescription(event.target.value)}
                        placeholder="Tell us about your business"
                        aria-label="Business description"
                        className="min-h-28"
                    />
                    <Button
                        type="submit"
                        disabled={
                            submitMutation.isPending ||
                            !businessName.trim() ||
                            !businessDescription.trim()
                        }
                    >
                        Submit Application
                    </Button>
                </form>
            )}
        </main>
    );
}
