import { z } from "zod";

export const listingConditions = [
    "new",
    "like-new",
    "used",
    "refurbished",
] as const;

export const listingStatuses = [
    "pending",
    "approved",
    "rejected",
    "sold",
    "active",
] as const;

export const listingCreateSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Title must be at least 3 characters.")
        .max(120, "Title cannot exceed 120 characters."),
    description: z
        .string()
        .trim()
        .min(20, "Description must be at least 20 characters.")
        .max(5000, "Description cannot exceed 5000 characters."),
    images: z
        .array(z.url("Enter a valid image URL."))
        .min(1, "Add at least one image.")
        .max(10, "A listing can include up to 10 images."),
    price: z
        .number()
        .finite("Price must be a valid number.")
        .positive("Price must be greater than zero."),
    categoryId: z.string().trim().min(1, "Select a category."),
    condition: z.enum(listingConditions),
    location: z
        .string()
        .trim()
        .min(2, "Location must be at least 2 characters.")
        .max(120, "Location cannot exceed 120 characters."),
});

export const listingPatchSchema = listingCreateSchema.partial().strict();

export const listingStatusSchema = z.object({
    status: z.enum(listingStatuses),
});

export const listingFeatureSchema = z.object({
    isFeatured: z.boolean(),
});

export type ListingCreateInput = z.infer<typeof listingCreateSchema>;
export type ListingPatchInput = z.infer<typeof listingPatchSchema>;
