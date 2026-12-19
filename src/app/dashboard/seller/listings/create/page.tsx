"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploader } from "@/components/common/ImageUploader";
import { bffPost, fetchCategories } from "@/lib/server-api";
import { listingCreateSchema, type ListingCreateInput } from "@/lib/schemas/listing";

export default function CreateListingPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [form, setForm] = useState<ListingCreateInput>({
        title: "",
        description: "",
        images: [],
        price: 0,
        categoryId: "",
        condition: "used",
        location: "",
    });
    const [imageUrls, setImageUrls] = useState("");

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: fetchCategories,
    });

    const createMutation = useMutation({
        mutationFn: (body: ListingCreateInput) =>
            bffPost<{ listing: { _id: string } }>("/listings", body),
        onSuccess: () => {
            toast.success("Listing submitted for admin review.");
            void queryClient.invalidateQueries({
                queryKey: ["listings", "mine"],
            });
            router.replace("/dashboard/seller/listings");
        },
        onError: (error: Error) => toast.error(error.message),
    });

    function updateField(
        name: "title" | "description" | "price" | "categoryId" | "condition" | "location",
        value: string,
    ) {
        setForm((current) => ({
            ...current,
            [name]:
                name === "price"
                    ? Number(value)
                    : name === "condition"
                      ? (value as ListingCreateInput["condition"])
                      : value,
        }));
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const images = imageUrls
            .split("\n")
            .map((url) => url.trim())
            .filter(Boolean);
        const parsed = listingCreateSchema.safeParse({ ...form, images });
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message || "Invalid listing.");
            return;
        }
        createMutation.mutate(parsed.data);
    }

    return (
        <main className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">
            <p className="text-sm text-muted-foreground">Seller listing</p>
            <h1 className="font-display text-3xl font-bold">Create Listing</h1>
            <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="listing-title">Title</label>
                    <Input
                        id="listing-title"
                        value={form.title}
                        onChange={(event) => updateField("title", event.target.value)}
                        required
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="listing-description">Description</label>
                    <Textarea
                        id="listing-description"
                        value={form.description}
                        onChange={(event) => updateField("description", event.target.value)}
                        className="min-h-32"
                        required
                    />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-category">Category</label>
                        <select
                            id="listing-category"
                            value={form.categoryId}
                            onChange={(event) => updateField("categoryId", event.target.value)}
                            className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                            required
                        >
                            <option value="">Select a category</option>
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
                            value={form.condition}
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
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="listing-location">Location</label>
                        <Input
                            id="listing-location"
                            value={form.location}
                            onChange={(event) => updateField("location", event.target.value)}
                            placeholder="Dhaka"
                            required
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
                        placeholder={"https://example.com/image-1.jpg\nhttps://example.com/image-2.jpg"}
                        className="min-h-24"
                    />
                    <p className="text-xs text-muted-foreground">
                        Enter one image URL per line.
                    </p>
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
                    <Button type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending ? "Submitting..." : "Submit Listing"}
                    </Button>
                </div>
            </form>
        </main>
    );
}
