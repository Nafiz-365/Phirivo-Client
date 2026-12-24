"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    LayoutDashboard,
    MessageSquareText,
    Package,
    ShieldCheck,
    Store,
    UserRound,
    Users,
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

interface CountRow {
    _id: string;
    count: number;
}

interface AdminStats {
    users: CountRow[];
    totalSellers: number;
    listings: CountRow[];
    applications: CountRow[];
}

export default function AdminProfilePage() {
    const { user } = useAuth();
    const profileQuery = useMyProfile();
    const updateMutation = useUpdateMyProfile();
    const statsQuery = useQuery({
        queryKey: ["admin", "stats"],
        queryFn: () => bffGet<{ stats: AdminStats }>("/admin/stats"),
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
    const displayName =
        draft.values.name.trim() ||
        profile?.name ||
        user?.name ||
        "Administrator";
    const memberSince = profile?.createdAt
        ? formatProfileMonthYear(profile.createdAt)
        : null;
    const trimmedName = draft.values.name.trim();
    const isValid =
        trimmedName.length >= PROFILE_LIMITS.nameMin &&
        trimmedName.length <= PROFILE_LIMITS.nameMax;

    const stats = statsQuery.data?.stats;
    const totalUsers =
        stats?.users.reduce((sum, row) => sum + row.count, 0) ?? 0;
    const totalListings =
        stats?.listings.reduce((sum, row) => sum + row.count, 0) ?? 0;
    const pendingSellers =
        stats?.applications.find((row) => row._id === "pending")?.count ??
        0;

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
                    toast.success("Admin profile updated.");
                },
            },
        );
    }

    return (
        <ProfileShell
            eyebrow="Admin account"
            title="Administrator Profile"
            description="Manage your operator account and jump to platform controls."
            actions={
                <Button
                    nativeButton={false}
                    variant="outline"
                    size="sm"
                    className="h-10 rounded-xl"
                    render={<Link href="/dashboard/admin" />}
                >
                    <LayoutDashboard aria-hidden="true" />
                    Admin overview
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
                    title="Admin profile unavailable"
                    description="We could not find your administrator profile. Try refreshing the page."
                    onRetry={() => void profileQuery.refetch()}
                    isRetrying={profileQuery.isFetching}
                />
            ) : (
                <>
                    <Card className="rounded-2xl bg-muted/30 shadow-xs">
                        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-center gap-4">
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
                                    <ProfileRoleBadge role="admin" />
                                    <h2 className="mt-2 wrap-break-word font-display text-xl font-bold sm:text-2xl">
                                        {displayName}
                                    </h2>
                                    <p className="mt-0.5 break-all text-sm text-muted-foreground">
                                        {email}
                                    </p>
                                    <p className="mt-1.5 text-xs text-muted-foreground">
                                        {memberSince
                                            ? `Member since ${memberSince}`
                                            : "Platform administrator"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/70 p-3 sm:ml-auto">
                                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                                    <ShieldCheck
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold">
                                        Administrator access
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        Platform management enabled
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
                        <ProfileSection
                            icon={UserRound}
                            title="Operator details"
                            description="Contact information for your admin account."
                        >
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <ProfileField
                                        id="admin-name"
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
                                        id="admin-email"
                                        label="Email"
                                        value={email}
                                        disabled
                                        hint="Email cannot be changed here."
                                    />
                                </div>
                                <ProfileField
                                    id="admin-phone"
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
                                    id="admin-address"
                                    label="Address"
                                    value={draft.values.address}
                                    onChange={(value) =>
                                        draft.setField("address", value)
                                    }
                                    multiline
                                    rows={3}
                                    maxLength={PROFILE_LIMITS.addressMax}
                                    showCount
                                    placeholder="Office or operating location"
                                />
                                <ProfileFormActions
                                    isDirty={draft.isDirty}
                                    isPending={updateMutation.isPending}
                                    isUploading={isUploading}
                                    isValid={isValid}
                                    validationMessage="Enter a name with at least 2 characters."
                                    onReset={draft.reset}
                                    submitLabel="Save admin profile"
                                />
                            </form>
                        </ProfileSection>

                        <div className="min-w-0 space-y-4">
                            <ProfileSection
                                icon={ShieldCheck}
                                title="Admin tools"
                                description="Jump to platform management."
                            >
                                <div className="space-y-1">
                                    <ProfileLinkRow
                                        href="/dashboard/admin/users"
                                        icon={Users}
                                        label="Users"
                                        description="Manage marketplace accounts"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/admin/sellers"
                                        icon={Store}
                                        label="Seller applications"
                                        description="Review seller requests"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/admin/listings"
                                        icon={Package}
                                        label="Listings"
                                        description="Moderate marketplace items"
                                    />
                                    <ProfileLinkRow
                                        href="/dashboard/admin/reviews"
                                        icon={MessageSquareText}
                                        label="Reviews"
                                        description="Moderate buyer feedback"
                                    />
                                </div>
                            </ProfileSection>

                            <ProfileSection
                                icon={Users}
                                title="Platform snapshot"
                                description="Current marketplace totals."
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
                                            label="Users"
                                            value={totalUsers}
                                            icon={Users}
                                        />
                                        <ProfileStat
                                            label="Sellers"
                                            value={stats.totalSellers}
                                            icon={Store}
                                        />
                                        <ProfileStat
                                            label="Listings"
                                            value={totalListings}
                                            icon={Package}
                                        />
                                        <ProfileStat
                                            label="Pending sellers"
                                            value={pendingSellers}
                                            icon={ShieldCheck}
                                        />
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                                        <span>
                                            Platform snapshot unavailable.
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
                        </div>
                    </div>
                </>
            )}
        </ProfileShell>
    );
}
