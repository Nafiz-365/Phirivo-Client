"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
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

interface SellerProfile {
    businessName?: string;
    businessDescription?: string;
    phone?: string;
    address?: string;
    image?: string;
}

export default function SellerProfilePage() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const profileQuery = useQuery({
        queryKey: ["profile", "me"],
        queryFn: () => bffGet<{ user: SellerProfile }>("/users/me"),
    });
    const [businessName, setBusinessName] = useState<string>();
    const [businessDescription, setBusinessDescription] = useState<string>();
    const [phone, setPhone] = useState<string>();
    const [address, setAddress] = useState<string>();
    const [image, setImage] = useState<string>();
    const profile = profileQuery.data?.user;

    const updateMutation = useMutation({
        mutationFn: () =>
            bffPatch("/users/me", {
                businessName:
                    businessName ?? profile?.businessName ?? user?.businessName ?? "",
                businessDescription:
                    businessDescription ??
                    profile?.businessDescription ??
                    user?.businessDescription ??
                    "",
                phone: phone ?? profile?.phone ?? "",
                address: address ?? profile?.address ?? "",
                image: image ?? profile?.image ?? "",
            }),
        onSuccess: () => {
            toast.success("Seller profile updated.");
            void queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    if (profileQuery.isLoading) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <h1 className="font-display text-3xl font-bold">Seller Profile</h1>
                <Skeleton className="h-80 w-full" />
            </main>
        );
    }

    if (!profile && profileQuery.isError) {
        return (
            <main className="space-y-6 p-4 sm:p-6 lg:p-8">
                <h1 className="font-display text-3xl font-bold">Seller Profile</h1>
                <p className="rounded-xl border border-destructive/20 p-5 text-sm text-destructive">
                    Could not load your profile.
                </p>
                <Button
                    variant="outline"
                    onClick={() => void profileQuery.refetch()}
                    disabled={profileQuery.isFetching}
                >
                    {profileQuery.isFetching ? "Retrying..." : "Try again"}
                </Button>
            </main>
        );
    }
    if (!profile) return null;

    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Seller account</p>
                <h1 className="font-display text-3xl font-bold">
                    Seller Profile
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Update the business and contact details buyers see.
                </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(240px,0.65fr)_minmax(0,1.35fr)]">
                <Card className="h-fit rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-lg">
                            Business summary
                        </CardTitle>
                        <CardDescription>
                            Your current seller identity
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
                                    {(businessName ??
                                        profile.businessName ??
                                        user?.businessName ??
                                        "S")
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
                                    {businessName ??
                                        profile.businessName ??
                                        user?.businessName ??
                                        "Seller"}
                                </p>
                                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                    {businessDescription ??
                                        profile.businessDescription ??
                                        user?.businessDescription ??
                                        "Seller account"}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-lg">
                            Business information
                        </CardTitle>
                        <CardDescription>
                            Keep listing and contact details current.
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
                                    htmlFor="seller-business-name"
                                    className="text-sm font-medium"
                                >
                                    Business name
                                </label>
                                <Input
                                    id="seller-business-name"
                                    value={
                                        businessName ??
                                        profile.businessName ??
                                        ""
                                    }
                                    onChange={(event) =>
                                        setBusinessName(event.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="seller-business-description"
                                    className="text-sm font-medium"
                                >
                                    Business description
                                </label>
                                <Textarea
                                    id="seller-business-description"
                                    value={
                                        businessDescription ??
                                        profile.businessDescription ??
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
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="seller-phone"
                                        className="text-sm font-medium"
                                    >
                                        Phone
                                    </label>
                                    <Input
                                        id="seller-phone"
                                        value={phone ?? profile.phone ?? ""}
                                        onChange={(event) =>
                                            setPhone(event.target.value)
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="seller-address"
                                        className="text-sm font-medium"
                                    >
                                        Address
                                    </label>
                                    <Textarea
                                        id="seller-address"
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
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={updateMutation.isPending}
                                >
                                    {updateMutation.isPending
                                        ? "Saving..."
                                        : "Save Seller Profile"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
