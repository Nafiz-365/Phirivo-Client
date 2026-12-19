"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bffGet, bffPatch } from "@/lib/server-api";

interface SellerProfile {
    businessName?: string;
    businessDescription?: string;
    phone?: string;
    address?: string;
    image?: string;
}

export default function SellerProfilePage() {
    const { user } = useAuth();
    const profileQuery = useQuery({
        queryKey: ["profile", "me"],
        queryFn: () => bffGet<{ user: SellerProfile }>("/users/me"),
    });
    const [businessName, setBusinessName] = useState("");
    const [businessDescription, setBusinessDescription] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const profile = profileQuery.data?.user;

    const updateMutation = useMutation({
        mutationFn: () =>
            bffPatch("/users/me", {
                businessName: businessName || profile?.businessName || user?.businessName,
                businessDescription: businessDescription || profile?.businessDescription || user?.businessDescription,
                phone: phone || profile?.phone,
                address: address || profile?.address,
            }),
        onSuccess: () => toast.success("Seller profile updated."),
        onError: (error: Error) => toast.error(error.message),
    });

    return (
        <main className="mx-auto max-w-2xl space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">Seller Profile</h1>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    updateMutation.mutate();
                }}
                className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
                <Input
                    value={businessName || profile?.businessName || ""}
                    onChange={(event) => setBusinessName(event.target.value)}
                    placeholder="Business name"
                />
                <Textarea
                    value={businessDescription || profile?.businessDescription || ""}
                    onChange={(event) => setBusinessDescription(event.target.value)}
                    placeholder="Business description"
                    className="min-h-28"
                />
                <Input
                    value={phone || profile?.phone || ""}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Phone"
                />
                <Textarea
                    value={address || profile?.address || ""}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Address"
                    className="min-h-24"
                />
                <Button type="submit" disabled={updateMutation.isPending}>
                    Save Seller Profile
                </Button>
            </form>
        </main>
    );
}
