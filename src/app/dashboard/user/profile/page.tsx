"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { ImageUploader } from "@/components/common/ImageUploader";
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
    const queryClient = useQueryClient();
    const profileQuery = useQuery({
        queryKey: ["profile", "me"],
        queryFn: () => bffGet<{ user: Profile }>("/users/me"),
    });
    const [name, setName] = useState<string>();
    const [image, setImage] = useState<string>();
    const [phone, setPhone] = useState<string>();
    const [address, setAddress] = useState<string>();

    const profile = profileQuery.data?.user;
    const updateMutation = useMutation({
        mutationFn: () =>
            bffPatch("/users/me", {
                name: name ?? profile?.name ?? user?.name ?? "",
                image: image ?? profile?.image ?? "",
                phone: phone ?? profile?.phone ?? "",
                address: address ?? profile?.address ?? "",
            }),
        onSuccess: () => {
            toast.success("Profile updated.");
            void queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    if (profileQuery.isLoading) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Account"
                    title="Profile Settings"
                    description="Update your personal details and contact information."
                />
                <Skeleton className="h-72 w-full rounded-2xl" />
            </main>
        );
    }

    if (!profile && profileQuery.isError) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <DashboardPageHeader
                    eyebrow="Account"
                    title="Profile Settings"
                    description="Update your personal details and contact information."
                />
                <Card className="rounded-2xl border-destructive/25 bg-destructive/5">
                    <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-destructive">
                            Could not load your profile.
                        </p>
                        <Button
                            variant="outline"
                            className="h-10 rounded-xl"
                            onClick={() => void profileQuery.refetch()}
                            disabled={profileQuery.isFetching}
                        >
                            {profileQuery.isFetching
                                ? "Retrying..."
                                : "Try again"}
                        </Button>
                    </CardContent>
                </Card>
            </main>
        );
    }
    if (!profile) return null;

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <DashboardPageHeader
                eyebrow="Account"
                title="Profile Settings"
                description="Update your personal details and contact information."
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(240px,0.65fr)_minmax(0,1.35fr)]">
                <Card className="h-fit rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-lg">
                            Account summary
                        </CardTitle>
                        <CardDescription>
                            Your current Phirivo profile
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4">
                            <Avatar className="size-16">
                                {(image ?? profile.image ?? user?.image) && (
                                    <AvatarImage
                                        src={
                                            image ??
                                            profile.image ??
                                            user?.image ??
                                            ""
                                        }
                                        alt=""
                                    />
                                )}
                                <AvatarFallback>
                                    {(name ??
                                        profile.name ??
                                        user?.name ??
                                        "P")
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .map((part) => part[0])
                                        .join("")
                                        .toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                                <p className="truncate font-display font-semibold">
                                    {name ??
                                        profile.name ??
                                        user?.name ??
                                        "Phirivo member"}
                                </p>
                                <p className="mt-1 truncate text-sm text-muted-foreground">
                                    {profile.email || user?.email}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-lg">
                            Personal information
                        </CardTitle>
                        <CardDescription>
                            These details appear on your account.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                updateMutation.mutate();
                            }}
                            className="space-y-5"
                        >
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="profile-name"
                                    className="text-sm font-medium"
                                >
                                    Full name
                                </label>
                                <Input
                                    id="profile-name"
                                    value={name ?? profile.name ?? ""}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                    minLength={2}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="profile-email"
                                    className="text-sm font-medium"
                                >
                                    Email
                                </label>
                                <Input
                                    id="profile-email"
                                    value={profile.email || user?.email || ""}
                                    disabled
                                />
                            </div>
                            <div className="space-y-1.5">
                                <p className="text-sm font-medium">
                                    Profile image
                                </p>
                                <ImageUploader
                                    purpose="profile"
                                    multiple={false}
                                    onUploaded={(urls) =>
                                        setImage(urls[0])
                                    }
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profile-phone"
                                        className="text-sm font-medium"
                                    >
                                        Phone
                                    </label>
                                    <Input
                                        id="profile-phone"
                                        value={phone ?? profile.phone ?? ""}
                                        onChange={(event) =>
                                            setPhone(event.target.value)
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profile-address"
                                        className="text-sm font-medium"
                                    >
                                        Address
                                    </label>
                                    <Textarea
                                        id="profile-address"
                                        value={
                                            address ?? profile.address ?? ""
                                        }
                                        onChange={(event) =>
                                            setAddress(event.target.value)
                                        }
                                        className="min-h-24"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={
                                        updateMutation.isPending ||
                                        (
                                            name ??
                                            profile.name ??
                                            user?.name ??
                                            ""
                                        ).trim().length < 2
                                    }
                                >
                                    {updateMutation.isPending
                                        ? "Saving..."
                                        : "Save Changes"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
