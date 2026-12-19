"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageUploader } from "@/components/common/ImageUploader";
import { bffGet, bffPatch, fetchCategories } from "@/lib/server-api";
import { listingPatchSchema, type ListingPatchInput } from "@/lib/schemas/listing";
import type { Listing } from "@/lib/listings";

export default function EditListingPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;

    const listingQuery = useQuery({
        queryKey: ["listings", "mine", id],
        queryFn: () => bffGet<{ listing: Listing }>(`/listings/mine/${id}`),
        enabled: Boolean(id),
    });

    if (listingQuery.isLoading) {
        return (
            <main className="mx-auto max-w-3xl space-y-4 p-6">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-96 w-full" />
            </main>
        );
    }

    if (listingQuery.isError || !listingQuery.data?.listing) {
        return (
            <main className="mx-auto max-w-xl p-8 text-center">
                <h1 className="font-display text-2xl font-bold">Listing unavailable</h1>
                <Button
                    nativeButton={false}
                    render={<Link href="/dashboard/seller/listings" />}
                    className="mt-5"
                >
                    Back to Listings
                </Button>
            </main>
        );
    }

    return <EditListingForm listing={listingQuery.data.listing} id={id} />;
}

function EditListingForm({ listing, id }: { listing: Listing; id: string }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [form, setForm] = useState<ListingPatchInput>({
        title: listing.title,
        description: listing.description,
        images: listing.images,
        price: listing.price,
        categoryId: String(listing.categoryId),
        condition: listing.condition,
        location: listing.location,
    });
    const [imageUrls, setImageUrls] = useState(
        listing.images?.join("\n") || "",
    );

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    const updateMutation = useMutation({
        mutationFn: (body: ListingPatchInput) =>
            bffPatch<{ listing: Listing }>(`/listings/${id}`, body),
        onSuccess: () => {
            toast.success("Listing updated.");
            void queryClient.invalidateQueries({
                queryKey: ["listings", "mine"],
            });
            router.replace("/dashboard/seller/listings");
        },
        onError: (error: Error) => toast.error(error.message),
    });

    function updateField(
        name: keyof ListingPatchInput,
        value: string,
    ) {
        setForm((current) => ({
            ...current,
            [name]:
                name === "price"
                    ? Number(value)
                    : name === "condition"
                      ? (value as ListingPatchInput["condition"])
                      : value,
        }));
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const images = imageUrls
            .split("\n")
            .map((url) => url.trim())
            .filter(Boolean);
        const parsed = listingPatchSchema.safeParse({ ...form, images });
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message || "Invalid listing.");
            return;
        }
        updateMutation.mutate(parsed.data);
    }

    return (
        <main className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">
            <p className="text-sm text-muted-foreground">Seller listing</p>
            <h1 className="font-display text-3xl font-bold">Edit Listing</h1>
            <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="listing-title">Title</label>
                    <Input
                        id="listing-title"
                        value={form.title || ""}
                        onChange={(event) => updateField("title", event.target.value)}
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="listing-description">Description</label>
                    <Textarea
                        id="listing-description"
                        value={form.description || ""}
                        onChange={(event) => updateField("description", event.target.value)}
                        className="min-h-32"
                    />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-category">Category</label>
                        <select
                            id="listing-category"
                            value={form.categoryId || ""}
                            onChange={(event) => updateField("categoryId", event.target.value)}
                            className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                        >
                            {categoriesQuery.data?.map((category) => (
                                <option key={category._id} value={category._id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-condition">Condition</label>
                        <select
                            id="listing-condition"
                            value={form.condition || "used"}
                            onChange={(event) => updateField("condition", event.target.value)}
                            className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                        >
                            <option value="new">New</option>
                            <option value="like-new">Like new</option>
                            <option value="used">Used</option>
                            <option value="refurbished">Refurbished</option>
                        </select>
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-price">Price (BDT)</label>
                        <Input
                            id="listing-price"
                            type="number"
                            min="1"
                            value={form.price || ""}
                            onChange={(event) => updateField("price", event.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-location">Location</label>
                        <Input
                            id="listing-location"
                            value={form.location || ""}
                            onChange={(event) => updateField("location", event.target.value)}
                        />
                    </div>
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="listing-images">Image URLs</label>
                    <ImageUploader
                        purpose="listing"
                        onUploaded={(urls) =>
                            setImageUrls((current) =>
                                [...current.split("\n").filter(Boolean), ...urls].join("\n"),
                            )
                        }
                    />
                    <Textarea
                        id="listing-images"
                        value={imageUrls}
                        onChange={(event) => setImageUrls(event.target.value)}
                        className="min-h-24"
                    />
                </div>
                <div className="flex justify-end gap-2">
                    <Button
                        nativeButton={false}
                        type="button"
                        variant="outline"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={updateMutation.isPending}>
                        {updateMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </form>
        </main>
    );
}
