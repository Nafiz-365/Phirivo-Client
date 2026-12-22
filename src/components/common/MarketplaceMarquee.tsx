"use client";

import {
    BadgeCheck,
    CreditCard,
    Leaf,
    MapPin,
    MessageSquareText,
    ShieldCheck,
    Sparkles,
    Store,
} from "lucide-react";

const MARQUEE_ITEMS = [
    { icon: BadgeCheck, label: "Verified community sellers" },
    { icon: ShieldCheck, label: "Every listing admin moderated" },
    { icon: CreditCard, label: "Secure BDT checkout via Stripe" },
    { icon: MapPin, label: "Local finds across Bangladesh" },
    { icon: Leaf, label: "Give good things a second life" },
    { icon: MessageSquareText, label: "Honest buyer reviews" },
    { icon: Sparkles, label: "New, like-new & refurbished goods" },
    { icon: Store, label: "Turn unused items into cash" },
] as const;

export function MarketplaceMarquee() {
    return (
        <div
            aria-label="Marketplace highlights"
            className="group/marquee relative overflow-hidden border-y border-primary/20 bg-primary text-primary-foreground"
        >
            <div className="flex w-max animate-marquee items-center py-3.5">
                {[0, 1].map((track) => (
                    <div
                        key={track}
                        aria-hidden={track === 1}
                        className="flex shrink-0 items-center gap-8 pr-8"
                    >
                        {MARQUEE_ITEMS.map(({ icon: Icon, label }) => (
                            <span
                                key={`${track}-${label}`}
                                className="flex items-center gap-2.5 whitespace-nowrap text-xs font-medium tracking-wide text-primary-foreground/95 sm:text-sm"
                            >
                                <Icon
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-accent"
                                    strokeWidth={1.75}
                                />
                                {label}
                                <span
                                    aria-hidden="true"
                                    className="ml-5 size-1 rounded-full bg-primary-foreground/30"
                                />
                            </span>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
