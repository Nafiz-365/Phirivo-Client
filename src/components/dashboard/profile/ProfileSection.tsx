import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProfileSection({
    icon: Icon,
    title,
    description,
    action,
    children,
    className,
    contentClassName,
}: {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}) {
    return (
        <Card className={cn("rounded-2xl shadow-xs", className)}>
            <CardHeader>
                <div className="flex items-start gap-3">
                    {Icon && (
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <Icon aria-hidden="true" className="size-4" />
                        </span>
                    )}
                    <div className="min-w-0">
                        <CardTitle className="font-display text-base">
                            {title}
                        </CardTitle>
                        {description && (
                            <CardDescription className="mt-0.5 text-xs leading-5">
                                {description}
                            </CardDescription>
                        )}
                    </div>
                </div>
                {action && <CardAction>{action}</CardAction>}
            </CardHeader>
            <CardContent className={contentClassName}>{children}</CardContent>
        </Card>
    );
}

export function ProfileLinkRow({
    href,
    icon: Icon,
    label,
    description,
}: {
    href: string;
    icon: LucideIcon;
    label: string;
    description?: string;
}) {
    return (
        <Link
            href={href}
            className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                <Icon aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                    {label}
                </span>
                {description && (
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {description}
                    </span>
                )}
            </span>
            <ArrowRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
            />
        </Link>
    );
}
