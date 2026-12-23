import { Clock, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type ProfileRole = "buyer" | "seller" | "admin" | "applicant";

const ROLE_META: Record<
    ProfileRole,
    {
        label: string;
        icon: typeof ShoppingBag;
        className: string;
    }
> = {
    buyer: {
        label: "Buyer",
        icon: ShoppingBag,
        className: "border-primary/20 bg-primary/5 text-primary",
    },
    seller: {
        label: "Verified seller",
        icon: Store,
        className: "border-primary/25 bg-primary/10 text-primary",
    },
    applicant: {
        label: "Seller applicant",
        icon: Clock,
        className: "border-accent/40 bg-accent/10 text-accent-foreground",
    },
    admin: {
        label: "Administrator",
        icon: ShieldCheck,
        className: "border-foreground/15 bg-background text-foreground",
    },
};

export function ProfileRoleBadge({
    role,
    label,
    className,
}: {
    role: ProfileRole;
    label?: string;
    className?: string;
}) {
    const meta = ROLE_META[role];
    const Icon = meta.icon;

    return (
        <Badge
            variant="outline"
            className={cn(
                "h-6 gap-1.5 px-2 normal-case tracking-normal",
                meta.className,
                className,
            )}
        >
            <Icon aria-hidden="true" />
            {label ?? meta.label}
        </Badge>
    );
}
