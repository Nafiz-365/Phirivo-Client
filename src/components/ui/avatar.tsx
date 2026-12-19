import { cn } from "@/lib/utils";

type AvatarProps = React.ComponentProps<"span">;

function Avatar({ className, ...props }: AvatarProps) {
    return (
        <span
            className={cn(
                "relative flex size-9 shrink-0 overflow-hidden rounded-full",
                className,
            )}
            {...props}
        />
    );
}

function AvatarImage({
    className,
    alt,
    ...props
}: React.ComponentProps<"img">) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            alt={alt ?? ""}
            className={cn("aspect-square size-full object-cover", className)}
            {...props}
        />
    );
}

function AvatarFallback({
    className,
    ...props
}: React.ComponentProps<"span">) {
    return (
        <span
            className={cn(
                "flex size-full items-center justify-center rounded-full bg-muted text-sm font-medium text-primary",
                className,
            )}
            {...props}
        />
    );
}

export { Avatar, AvatarFallback, AvatarImage };
