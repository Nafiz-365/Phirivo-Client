"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    DollarSign,
    Link2,
    MapPin,
    Package,
    Plus,
    ShoppingBag,
    Store,
    Truck,
    UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileAvatarEditor } from "@/components/dashboard/profile/ProfileAvatarEditor";
import { ProfileField } from "@/components/dashboard/profile/ProfileField";
import { ProfileFormActions } from "@/components/dashboard/profile/ProfileFormActions";
import { ProfileRoleBadge } from "@/components/dashboard/profile/ProfileRoleBadge";
import {
    ProfileLinkRow,
    ProfileSection,
} from "@/components/dashboard/profile/ProfileSection";
import { ProfileShell } from "@/components/dashboard/profile/ProfileShell";
import { ProfileStat } from "@/components/dashboard/profile/ProfileStat";
import {
    ProfileErrorState,
    ProfileLoadingState,
} from "@/components/dashboard/profile/ProfileStates";
import { ShopBannerEditor } from "@/components/dashboard/profile/ShopBannerEditor";
import { ShopPromotePanel } from "@/components/dashboard/profile/ShopPromotePanel";
import { useAuth } from "@/context/AuthContext";
import {
    useMyProfile,
    useProfileDraft,
    useUpdateMyProfile,
} from "@/hooks/use-profile";
import {
    formatProfileMonthYear,
    PROFILE_LIMITS,
} from "@/lib/profile";
import { bffGet } from "@/lib/server-api";

interface SellerStats {
    totalListings: number;
    listingStatuses?: Array<{ _id: string; count: number }>;
    totalOrders: number;
    totalRevenue: number;
    pendingShipments: number;
}

export default function SellerProfilePage() {
    const { user } = useAuth();
    const profileQuery = useMyProfile();
    const updateMutation = useUpdateMyProfile();
    const statsQuery = useQuery({
        queryKey: ["dashboard", "seller", "stats"],
        queryFn: () =>
            bffGet<{ stats: SellerStats }>("/orders/sales/stats"),
    });
    const [isUploading, setIsUploading] = useState(false);

    const profile = profileQuery.data?.user;
    const draft = useProfileDraft({
        businessName:
            profile?.businessName ?? user?.businessName ?? "",
        businessDescription:
            profile?.businessDescription ??
            user?.businessDescription ??
            "",
        name: profile?.name ?? user?.name ?? "",
        image: profile?.image ?? user?.image ?? "",
        phone: profile?.phone ?? user?.phone ?? "",
        address: profile?.address ?? user?.address ?? "",
        shopBanner: profile?.shopBanner ?? "",
        shopTagline: profile?.shopTagline ?? "",
        shopLocation: profile?.shopLocation ?? "",
    });

    const email = profile?.email ?? user?.email ?? "";
    const displayStoreName =
        draft.values.businessName.trim() ||
        profile?.businessName ||
        user?.businessName ||
        "Your store";
    const displayOwnerName =
        draft.values.name.trim() ||
        profile?.name ||
        user?.name ||
        "Seller";
    const memberSince = profile?.createdAt
        ? formatProfileMonthYear(profile.createdAt)
        : null;
    const trimmedName = draft.values.name.trim();
    const trimmedBusinessName = draft.values.businessName.trim();
    const isValid =
        trimmedName.length >= PROFILE_LIMITS.nameMin &&
        trimmedName.length <= PROFILE_LIMITS.nameMax &&
        trimmedBusinessName.length > 0 &&
        trimmedBusinessName.length <= PROFILE_LIMITS.businessNameMax &&
        draft.values.shopTagline.length <=
            PROFILE_LIMITS.shopTaglineMax &&
        draft.values.shopLocation.length <= PROFILE_LIMITS.shopLocationMax;
    const stats = statsQuery.data?.stats;
    const approvedListings =
        stats?.listingStatuses?.reduce(
            (sum, row) =>
                row._id === "approved" || row._id === "active"
                    ? sum + row.count
                    : sum,
            0,
        ) ?? 0;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!draft.isDirty || !isValid || isUploading || updateMutation.isPending) {
            return;
        }

        updateMutation.mutate(
            {
                businessName: draft.values.businessName.trim(),
                businessDescription:
                    draft.values.businessDescription.trim(),
                name: draft.values.name.trim(),
                image: draft.values.image,
                phone: draft.values.phone.trim(),
                address: draft.values.address.trim(),
                shopBanner: draft.values.shopBanner,
                shopTagline: draft.values.shopTagline.trim(),
                shopLocation: draft.values.shopLocation.trim(),
            },
            {
                onSuccess: () => {
                    draft.reset();
                    toast.success("Store profile updated.");
                },
            },
        );
    }

    return (
        <ProfileShell
            eyebrow="Seller account"
            title="Store Profile"
            description="Manage the storefront identity, contact details, and business information buyers see."
            actions={
                <>
                    <Button
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl"
                        render={<Link href="/dashboard/seller/listings" />}
                    >
                        <Package aria-hidden="true" />
                        My listings
                    </Button>
                    <Button
                        nativeButton={false}
                        variant="accent"
                        size="sm"
                        className="h-10 rounded-xl"
                        render={
                            <Link href="/dashboard/seller/listings/create" />
                        }
                    >
                        <Plus aria-hidden="true" />
                        Create listing
                    </Button>
                </>
            }
        >
            {profileQuery.isLoading ? (
                <ProfileLoadingState />
            ) : !profile && profileQuery.isError ? (
                <ProfileErrorState
                    onRetry={() => void profileQuery.refetch()}
                    isRetrying={profileQuery.isFetching}
                />
            ) : !profile ? (
                <ProfileErrorState
                    title="Store profile unavailable"
                    description="We could not find your store profile details. Try refreshing the page."
                    onRetry={() => void profileQuery.refetch()}
                    isRetrying={profileQuery.isFetching}
                />
            ) : (
                <>
                    <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-xs">
                        <ShopBannerEditor
                            banner={draft.values.shopBanner}
                            storeName={displayStoreName}
                            onBannerChange={(url) =>
                                draft.setField("shopBanner", url)
                            }
                            onUploadingChange={setIsUploading}
                        />

                        <CardContent className="relative px-4 pb-5 pt-0 sm:px-5">
                            <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
                                <ProfileAvatarEditor
                                    name={displayStoreName}
                                    image={draft.values.image}
                                    onImageChange={(url) =>
                                        draft.setField("image", url)
                                    }
                                    onUploadingChange={setIsUploading}
                                    size="lg"
                                    shape="rounded"
                                    uploadLabel="Upload store logo"
                                    removeLabel="Remove logo"
                                />

                                <div className="min-w-0 flex-1 sm:pb-1">
                                    <ProfileRoleBadge role="seller" />
                                    <h2 className="mt-2 break-words font-display text-2xl font-bold">
                                        {displayStoreName}
                                    </h2>
                                    <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                                        {draft.values.shopTagline.trim() ||
                                            draft.values.businessDescription.trim() ||
                                            "Add a short tagline so buyers know what your store offers."}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5">
                                            <UserRound
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            {displayOwnerName}
                                        </span>
                                        {draft.values.shopLocation.trim() && (
                                            <span className="inline-flex max-w-full items-center gap-1.5">
                                                <MapPin
                                                    aria-hidden="true"
                                                    className="size-3.5 shrink-0"
                                                />
                                                <span className="truncate">
                                                    {
                                                        draft.values
                                                            .shopLocation
                                                    }
                                                </span>
                                            </span>
                                        )}
                                        {memberSince && (
                                            <span>
                                                Seller since {memberSince}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)]">
                        <form
                            onSubmit={handleSubmit}
                            className="min-w-0 space-y-4"
                        >
                            <ProfileSection
                                icon={Store}
                                title="Store identity"
                                description="Shown on your storefront and listing pages."
                            >
                                <div className="space-y-4">
                                    <p className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-xs leading-5 text-muted-foreground">
                                        Banner tip: use a 1200×400 px (3:1)
                                        image under 3 MB. Keep key text near
                                        the center so it stays visible on
                                        mobile. Logo and banner changes save
                                        with this profile.
                                    </p>
                                    <ProfileField
                                        id="seller-business-name"
                                        label="Business name"
                                        value={draft.values.businessName}
                                        onChange={(value) =>
                                            draft.setField(
                                                "businessName",
                                                value,
                                            )
                                        }
                                        required
                                        maxLength={
                                            PROFILE_LIMITS.businessNameMax
                                        }
                                        autoComplete="organization"
                                        placeholder="e.g. Dhaka Electronics"
                                    />
                                    <ProfileField
                                        id="seller-shop-tagline"
                                        label="Shop tagline"
                                        value={draft.values.shopTagline}
                                        onChange={(value) =>
                                            draft.setField(
                                                "shopTagline",
                                                value,
                                            )
                                        }
                                        maxLength={
                                            PROFILE_LIMITS.shopTaglineMax
                                        }
                                        showCount
                                        placeholder="e.g. Quality electronics at fair prices"
                                        hint="One short line shown under your shop name."
                                    />
                                    <ProfileField
                                        id="seller-business-description"
                                        label="Business description"
                                        value={
                                            draft.values.businessDescription
                                        }
                                        onChange={(value) =>
                                            draft.setField(
                                                "businessDescription",
                                                value,
                                            )
                                        }
                                        multiline
                                        rows={4}
                                        maxLength={
                                            PROFILE_LIMITS.businessDescriptionMax
                                        }
                                        showCount
                                        hint="Tell buyers what you sell and what makes your store different."
                                        placeholder="What do you sell? Describe your products, sourcing, and what makes your store unique."
                                    />
                                    <ProfileField
                                        id="seller-shop-location"
                                        label="Public shop area"
                                        value={draft.values.shopLocation}
                                        onChange={(value) =>
                                            draft.setField(
                                                "shopLocation",
                                                value,
                                            )
                                        }
                                        maxLength={
                                            PROFILE_LIMITS.shopLocationMax
                                        }
                                        showCount
                                        placeholder="e.g. Dhaka, Bangladesh"
                                        hint="Optional. Shown publicly on your shop page and listing card. Do not enter your full private address."
                                    />
                                    <div className="space-y-1.5">
                                        <p className="text-sm font-medium text-foreground">
                                            Shop link
                                        </p>
                                        <div className="flex h-10 items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3">
                                            <Link2
                                                aria-hidden="true"
                                                className="size-3.5 shrink-0 text-muted-foreground"
                                            />
                                            {profile.shopSlug ? (
                                                <Link
                                                    href={`/shops/${profile.shopSlug}`}
                                                    target="_blank"
                                                    className="min-w-0 flex-1 truncate font-mono text-xs text-foreground hover:text-primary hover:underline"
                                                >
                                                    /shops/{profile.shopSlug}
                                                </Link>
                                            ) : (
                                                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                                                    Generated automatically when
                                                    you save.
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs leading-5 text-muted-foreground">
                                            Auto-generated from your business
                                            name. If the name is taken, a number
                                            is added. Changing your business
                                            name updates the link; old links
                                            redirect automatically.
                                        </p>
                                    </div>
                                </div>
                            </ProfileSection>

                            <ProfileSection
                                icon={UserRound}
                                title="Contact & location"
                                description="Used for order coordination and buyer trust."
                            >
                                <div className="space-y-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <ProfileField
                                            id="seller-owner-name"
                                            label="Contact name"
                                            value={draft.values.name}
                                            onChange={(value) =>
                                                draft.setField("name", value)
                                            }
                                            required
                                            minLength={
                                                PROFILE_LIMITS.nameMin
                                            }
                                            maxLength={
                                                PROFILE_LIMITS.nameMax
                                            }
                                            autoComplete="name"
                                        />
                                        <ProfileField
                                            id="seller-email"
                                            label="Email"
                                            value={email}
                                            disabled
                                            hint="Email cannot be changed here."
                                        />
                                    </div>
                                    <ProfileField
                                        id="seller-phone"
                                        label="Phone"
                                        value={draft.values.phone}
                                        onChange={(value) =>
                                            draft.setField("phone", value)
                                        }
                                        maxLength={PROFILE_LIMITS.phoneMax}
                                        autoComplete="tel"
                                        inputMode="tel"
                                        placeholder="+880 1XXX XXXXXX"
                                    />
                                    <ProfileField
                                        id="seller-address"
                                        label="Address"
                                        value={draft.values.address}
                                        onChange={(value) =>
                                            draft.setField("address", value)
                                        }
                                        multiline
                                        rows={3}
                                        maxLength={PROFILE_LIMITS.addressMax}
                                        showCount
                                        placeholder="Store or pickup area, city"
                                    />
                                    <ProfileFormActions
                                        isDirty={draft.isDirty}
                                        isPending={updateMutation.isPending}
                                        isUploading={isUploading}
                                        isValid={isValid}
                                        validationMessage="Add a store name and a contact name with at least 2 characters."
                                        onReset={draft.reset}
                                        submitLabel="Save store profile"
                                    />
                                </div>
                            </ProfileSection>
                        </form>

                        <div className="min-w-0 space-y-4">
                            <ShopPromotePanel
                                shopSlug={profile.shopSlug}
                                storeName={displayStoreName}
                                tagline={draft.values.shopTagline}
                                description={
                                    draft.values.businessDescription
                                }
                                logo={draft.values.image}
                                banner={draft.values.shopBanner}
                                approvedListings={approvedListings}
                            />

                            <ProfileSection
                                icon={Package}
                                title="Store performance"
                                description="Live snapshot of your selling activity."
                            >
                                {statsQuery.isLoading ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        {Array.from({ length: 4 }).map(
                                            (_, index) => (
                                                <Skeleton
                                                    key={index}
                                                    className="h-16 rounded-xl"
                                                />
                                            ),
                                        )}
                                    </div>
                                ) : stats ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        <ProfileStat
                                            label="Listings"
                                            value={stats.totalListings}
                                            icon={Package}
                                        />
                                        <ProfileStat
                                            label="Orders"
                                            value={stats.totalOrders}
                                            icon={ShoppingBag}
                                        />
                                        <ProfileStat
                                            label="Revenue"
                                            value={stats.totalRevenue.toLocaleString(
                                                "en-BD",
                                            )}
                                            hint="BDT paid"
                                            icon={DollarSign}
                                        />
                                        <ProfileStat
                                            label="To ship"
                                            value={stats.pendingShipments}
                                            icon={Truck}
                                        />
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                                        <span>
                                            Performance unavailable right now.
                                        </span>
                                        <button
                                            type="button"
                                            disabled={statsQuery.isFetching}
                                            onClick={() =>
                                                void statsQuery.refetch()
                                            }
                                            className="shrink-0 cursor-pointer font-semibold text-primary hover:underline disabled:pointer-events-none disabled:opacity-50"
                                        >
                                            Retry
                                        </button>
                                    </div>
                                )}
                            </ProfileSection>

                            <ProfileSection
                                icon={Store}
                                title="Selling shortcuts"
                                description="Manage listings and sales."
                            >
                                <div className="space-y-1">
                                    <ProfileLinkRow
                                        href="/dashboard/seller/listings"
                                        icon={Package}
                                        label="My listings"
                                        description="Edit and manage inventory"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/seller/sales"
                                        icon={ShoppingBag}
                                        label="Sales"
                                        description="Orders and shipments"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/seller/listings/create"
                                        icon={Plus}
                                        label="Create listing"
                                        description="Add a new item"
                                    />
                                </div>
                            </ProfileSection>
                        </div>
                    </div>
                </>
            )}
        </ProfileShell>
    );
}
