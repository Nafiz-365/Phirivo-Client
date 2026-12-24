"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    ArrowRight,
    Clock,
    CreditCard,
    Heart,
    ShieldCheck,
    ShoppingBag,
    Star,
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
import { ProfileSection, ProfileLinkRow } from "@/components/dashboard/profile/ProfileSection";
import { ProfileShell } from "@/components/dashboard/profile/ProfileShell";
import { ProfileStat } from "@/components/dashboard/profile/ProfileStat";
import {
    ProfileErrorState,
    ProfileLoadingState,
} from "@/components/dashboard/profile/ProfileStates";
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

interface BuyerStats {
    totalOrders: number;
    amountSpent: number;
    wishlistCount: number;
}

export default function UserProfilePage() {
    const { user } = useAuth();
    const profileQuery = useMyProfile();
    const updateMutation = useUpdateMyProfile();
    const statsQuery = useQuery({
        queryKey: ["dashboard", "user", "stats"],
        queryFn: () =>
            bffGet<{ stats: BuyerStats }>("/orders/mine/stats"),
    });
    const [isUploading, setIsUploading] = useState(false);

    const profile = profileQuery.data?.user;
    const draft = useProfileDraft({
        name: profile?.name ?? user?.name ?? "",
        image: profile?.image ?? user?.image ?? "",
        phone: profile?.phone ?? user?.phone ?? "",
        address: profile?.address ?? user?.address ?? "",
    });

    const email = profile?.email ?? user?.email ?? "";
    const role = profile?.role ?? user?.role;
    const sellerStatus = profile?.sellerStatus ?? user?.sellerStatus;
    const isApplicant = role === "seller" && sellerStatus !== "approved";
    const displayName =
        draft.values.name.trim() ||
        profile?.name ||
        user?.name ||
        "Phirivo member";
    const memberSince = profile?.createdAt
        ? formatProfileMonthYear(profile.createdAt)
        : null;
    const trimmedName = draft.values.name.trim();
    const isValid =
        trimmedName.length >= PROFILE_LIMITS.nameMin &&
        trimmedName.length <= PROFILE_LIMITS.nameMax;
    const stats = statsQuery.data?.stats;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!draft.isDirty || !isValid || isUploading || updateMutation.isPending) {
            return;
        }

        updateMutation.mutate(
            {
                name: draft.values.name.trim(),
                image: draft.values.image,
                phone: draft.values.phone.trim(),
                address: draft.values.address.trim(),
            },
            {
                onSuccess: () => {
                    draft.reset();
                    toast.success("Personal profile updated.");
                },
            },
        );
    }

    return (
        <ProfileShell
            eyebrow="Buyer account"
            title="Personal Profile"
            description="Manage your personal details, photo, and contact information."
            actions={
                <Button
                    nativeButton={false}
                    variant="outline"
                    size="sm"
                    className="h-10 rounded-xl"
                    render={<Link href="/dashboard/user/orders" />}
                >
                    <ShoppingBag aria-hidden="true" />
                    View orders
                </Button>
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
                    title="Profile unavailable"
                    description="We could not find your profile details. Try refreshing the page."
                    onRetry={() => void profileQuery.refetch()}
                    isRetrying={profileQuery.isFetching}
                />
            ) : (
                <>
                    {isApplicant && (
                        <Card
                            size="sm"
                            className="rounded-2xl border-accent/40 bg-accent/5 shadow-none"
                        >
                            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3">
                                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent-foreground">
                                        <Clock
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold">
                                            Seller application in progress
                                        </p>
                                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                                            Your personal profile stays active
                                            while an admin reviews your
                                            application.
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    nativeButton={false}
                                    variant="outline"
                                    size="sm"
                                    className="h-9 shrink-0 rounded-xl"
                                    render={
                                        <Link
                                            href={
                                                sellerStatus === "rejected"
                                                    ? "/dashboard/user/become-seller"
                                                    : "/dashboard/seller/pending"
                                            }
                                        />
                                    }
                                >
                                    {sellerStatus === "rejected"
                                        ? "Update application"
                                        : "View status"}
                                    <ArrowRight aria-hidden="true" />
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    <Card className="rounded-2xl bg-primary/5 shadow-xs ring-primary/15">
                        <CardContent className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center">
                                <ProfileAvatarEditor
                                    name={displayName}
                                    image={draft.values.image}
                                    onImageChange={(url) =>
                                        draft.setField("image", url)
                                    }
                                    onUploadingChange={setIsUploading}
                                    size="lg"
                                />
                                <div className="min-w-0">
                                    <ProfileRoleBadge
                                        role={
                                            isApplicant ? "applicant" : "buyer"
                                        }
                                    />
                                    <h2 className="mt-2 wrap-break-word font-display text-xl font-bold sm:text-2xl">
                                        {displayName}
                                    </h2>
                                    <p className="mt-0.5 break-all text-sm text-muted-foreground">
                                        {email}
                                    </p>
                                    <p className="mt-1.5 text-xs text-muted-foreground">
                                        {memberSince
                                            ? `Member since ${memberSince}`
                                            : "Phirivo buyer account"}
                                    </p>
                                </div>
                            </div>

                            <div className="grid w-full grid-cols-3 gap-2 lg:w-auto lg:min-w-80">
                                {statsQuery.isLoading ? (
                                    Array.from({ length: 3 }).map(
                                        (_, index) => (
                                            <Skeleton
                                                key={index}
                                                className="h-16 rounded-xl"
                                            />
                                        ),
                                    )
                                ) : stats ? (
                                    <>
                                        <ProfileStat
                                            label="Orders"
                                            value={stats.totalOrders}
                                            icon={ShoppingBag}
                                        />
                                        <ProfileStat
                                            label="Total spent"
                                            value={stats.amountSpent.toLocaleString(
                                                "en-BD",
                                            )}
                                            hint="BDT paid"
                                            icon={CreditCard}
                                        />
                                        <ProfileStat
                                            label="Saved"
                                            value={stats.wishlistCount}
                                            icon={Heart}
                                        />
                                    </>
                                ) : (
                                    <div className="col-span-3 flex items-center justify-between gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                                        <span>Activity unavailable.</span>
                                        <button
                                            type="button"
                                            disabled={statsQuery.isFetching}
                                            onClick={() =>
                                                void statsQuery.refetch()
                                            }
                                            className="cursor-pointer font-semibold text-primary hover:underline disabled:pointer-events-none disabled:opacity-50"
                                        >
                                            Retry
                                        </button>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.85fr)]">
                        <ProfileSection
                            icon={UserRound}
                            title="Personal details"
                            description="Used for order updates and reviews."
                        >
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <ProfileField
                                        id="profile-name"
                                        label="Full name"
                                        value={draft.values.name}
                                        onChange={(value) =>
                                            draft.setField("name", value)
                                        }
                                        required
                                        minLength={PROFILE_LIMITS.nameMin}
                                        maxLength={PROFILE_LIMITS.nameMax}
                                        autoComplete="name"
                                    />
                                    <ProfileField
                                        id="profile-email"
                                        label="Email"
                                        value={email}
                                        disabled
                                        hint="Email cannot be changed here."
                                    />
                                </div>
                                <ProfileField
                                    id="profile-phone"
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
                                    id="profile-address"
                                    label="Address"
                                    value={draft.values.address}
                                    onChange={(value) =>
                                        draft.setField("address", value)
                                    }
                                    multiline
                                    rows={3}
                                    maxLength={PROFILE_LIMITS.addressMax}
                                    showCount
                                    placeholder="House, road, area, city"
                                />
                                <ProfileFormActions
                                    isDirty={draft.isDirty}
                                    isPending={updateMutation.isPending}
                                    isUploading={isUploading}
                                    isValid={isValid}
                                    validationMessage="Enter a name with at least 2 characters."
                                    onReset={draft.reset}
                                    submitLabel="Save profile"
                                />
                            </form>
                        </ProfileSection>

                        <div className="min-w-0 space-y-4">
                            <ProfileSection
                                icon={ShoppingBag}
                                title="Quick links"
                                description="Jump back into your buyer workspace."
                            >
                                <div className="space-y-1">
                                    <ProfileLinkRow
                                        href="/dashboard/user/orders"
                                        icon={ShoppingBag}
                                        label="Orders"
                                        description="Track purchases and deliveries"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/user/wishlist"
                                        icon={Heart}
                                        label="Wishlist"
                                        description="Saved listings"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/user/reviews"
                                        icon={Star}
                                        label="Reviews"
                                        description="Feedback you have shared"
                                    />
                                </div>
                            </ProfileSection>

                            <ProfileSection
                                icon={ShieldCheck}
                                title="Account"
                                description="Read-only account details."
                            >
                                <dl className="space-y-2.5 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Role
                                        </dt>
                                        <dd className="font-medium">
                                            {isApplicant
                                                ? "Seller applicant"
                                                : "Buyer"}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="inline-flex items-center gap-1.5 font-medium text-primary">
                                            <span className="size-1.5 rounded-full bg-primary" />
                                            Active
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Member since
                                        </dt>
                                        <dd className="font-medium">
                                            {memberSince ?? "—"}
                                        </dd>
                                    </div>
                                </dl>
                            </ProfileSection>
                        </div>
                    </div>
                </>
            )}
        </ProfileShell>
    );
}
