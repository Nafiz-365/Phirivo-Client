"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
    CheckCircle2,
    Circle,
    Copy,
    ExternalLink,
    Link2,
    Megaphone,
    MessageCircle,
    Share2,
    ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProfileSection } from "@/components/dashboard/profile/ProfileSection";
import { ShopBannerVisual } from "@/components/shop/ShopBannerVisual";
import { getInitials } from "@/lib/profile";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function ShopPromotePanel({
    shopSlug,
    storeName,
    tagline,
    description,
    logo,
    banner,
    approvedListings,
}: {
    shopSlug?: string | null;
    storeName: string;
    tagline?: string;
    description?: string;
    logo?: string | null;
    banner?: string | null;
    approvedListings: number;
}) {
    const origin = useSyncExternalStore(
        emptySubscribe,
        () => window.location.origin,
        () => "",
    );
    const canNativeShare = useSyncExternalStore(
        emptySubscribe,
        () => typeof navigator.share === "function",
        () => false,
    );

    const shopPath = shopSlug ? `/shops/${shopSlug}` : "";
    const shareUrl = origin && shopPath ? `${origin}${shopPath}` : "";
    const cleanTagline = tagline?.trim() || "";
    const shareMessage = `${storeName} on Phirivo${cleanTagline ? ` — ${cleanTagline}` : ""}`;
    const whatsappHref = shareUrl
        ? `https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${shareUrl}`)}`
        : undefined;
    const facebookHref = shareUrl
        ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
        : undefined;

    const checklist = [
        { label: "Logo uploaded", done: Boolean(logo) },
        { label: "Banner uploaded", done: Boolean(banner) },
        { label: "Tagline added", done: Boolean(cleanTagline) },
        {
            label: "Description added",
            done: Boolean(description?.trim()),
        },
        { label: "Active listing published", done: approvedListings > 0 },
    ];

    async function copyLink() {
        if (!shareUrl) return;
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success("Shop link copied.");
        } catch {
            toast.error("Could not copy the link. Copy it manually instead.");
        }
    }

    async function nativeShare() {
        if (!shareUrl) return;
        try {
            await navigator.share({
                title: `${storeName} on Phirivo`,
                text: shareMessage,
                url: shareUrl,
            });
        } catch (error) {
            if (error instanceof Error && error.name === "AbortError") return;
            toast.error("Could not open share options.");
        }
    }

    return (
        <ProfileSection
            icon={Megaphone}
            title="Promote your shop"
            description="Share your storefront link with buyers."
        >
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Shop link
                    </p>
                    <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2">
                        <Link2
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-muted-foreground"
                        />
                        {shopSlug ? (
                            <Link
                                href={`/shops/${shopSlug}`}
                                target="_blank"
                                className="min-w-0 flex-1 truncate font-mono text-xs text-foreground hover:text-primary hover:underline"
                            >
                                /shops/{shopSlug}
                            </Link>
                        ) : (
                            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                                Save profile to generate link
                            </span>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <Button
                        type="button"
                        variant="default"
                        size="sm"
                        className={cn(
                            "h-9 rounded-xl",
                            !canNativeShare && "col-span-2",
                        )}
                        disabled={!shareUrl}
                        onClick={copyLink}
                    >
                        <Copy aria-hidden="true" className="size-3.5" />
                        Copy link
                    </Button>
                    {canNativeShare && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 rounded-xl"
                            disabled={!shareUrl}
                            onClick={nativeShare}
                        >
                            <Share2 aria-hidden="true" className="size-3.5" />
                            Share
                        </Button>
                    )}
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-disabled={!whatsappHref || undefined}
                        className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-9 rounded-xl",
                            !whatsappHref && "pointer-events-none opacity-50",
                        )}
                    >
                        <MessageCircle
                            aria-hidden="true"
                            className="size-3.5"
                        />
                        WhatsApp
                    </a>
                    <a
                        href={facebookHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-disabled={!facebookHref || undefined}
                        className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-9 rounded-xl",
                            !facebookHref && "pointer-events-none opacity-50",
                        )}
                    >
                        <ThumbsUp aria-hidden="true" className="size-3.5" />
                        Facebook
                    </a>
                </div>

                {shopSlug ? (
                    <Button
                        nativeButton={false}
                        variant="accent"
                        size="sm"
                        className="h-9 w-full rounded-xl"
                        render={
                            <Link
                                href={`/shops/${shopSlug}`}
                                target="_blank"
                            />
                        }
                    >
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                        Visit shop
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        className="h-9 w-full rounded-xl"
                        disabled
                    >
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                        Visit shop
                    </Button>
                )}

                <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Mobile preview
                    </p>
                    <div className="mx-auto w-full max-w-56 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                        <ShopBannerVisual
                            banner={banner}
                            storeName={storeName}
                            className="h-16"
                        />
                        <div className="px-3 pb-3">
                            <Avatar className="-mt-4 size-9 rounded-xl shadow-xs ring-2 ring-card">
                                {logo && <AvatarImage src={logo} alt="" />}
                                <AvatarFallback className="rounded-xl text-xs font-semibold">
                                    {getInitials(storeName, "S")}
                                </AvatarFallback>
                            </Avatar>
                            <p className="mt-1.5 truncate text-xs font-semibold">
                                {storeName}
                            </p>
                            <p className="line-clamp-2 text-[10px] leading-4 text-muted-foreground">
                                {cleanTagline ||
                                    "Add a short tagline to introduce your shop."}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Publishing checklist
                    </p>
                    <ul className="space-y-1.5">
                        {checklist.map((item) => (
                            <li
                                key={item.label}
                                className="flex items-center gap-2 text-xs"
                            >
                                {item.done ? (
                                    <CheckCircle2
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-primary"
                                    />
                                ) : (
                                    <Circle
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-muted-foreground/50"
                                    />
                                )}
                                <span
                                    className={cn(
                                        item.done
                                            ? "text-foreground"
                                            : "text-muted-foreground",
                                    )}
                                >
                                    {item.label}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </ProfileSection>
    );
}
