"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bffGet, bffPatch } from "@/lib/server-api";

interface Profile {
    name?: string;
    email?: string;
    image?: string;
    phone?: string;
    address?: string;
}

export default function UserProfilePage() {
    const { user } = useAuth();
    const profileQuery = useQuery({
        queryKey: ["profile", "me"],
        queryFn: () => bffGet<{ user: Profile }>("/users/me"),
    });
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");

    const profile = profileQuery.data?.user;
    const updateMutation = useMutation({
        mutationFn: () => bffPatch("/users/me", { name: name || profile?.name || user?.name, phone, address }),
        onSuccess: () => toast.success("Profile updated."),
        onError: (error: Error) => toast.error(error.message),
    });

    return (
        <main className="mx-auto max-w-2xl space-y-6 p-6">
            <h1 className="font-display text-3xl font-bold">Profile Settings</h1>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    updateMutation.mutate();
                }}
                className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
                <Input
                    value={name || profile?.name || ""}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Full name"
                    aria-label="Full name"
                />
                <Input
                    value={profile?.email || user?.email || ""}
                    disabled
                    aria-label="Email"
                />
                <Input
                    value={phone || profile?.phone || ""}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Phone"
                    aria-label="Phone"
                />
                <Textarea
                    value={address || profile?.address || ""}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Address"
                    aria-label="Address"
                    className="min-h-24"
                />
                <Button type="submit" disabled={updateMutation.isPending}>
                    Save Changes
                </Button>
            </form>
        </main>
    );
}
