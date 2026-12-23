import { getInitials } from "@/lib/profile";
import { cn } from "@/lib/utils";

export function ShopBannerVisual({
    banner,
    storeName,
    className,
    imageClassName,
}: {
    banner?: string | null;
    storeName?: string | null;
    className?: string;
    imageClassName?: string;
}) {
    return (
        <div
            className={cn(
                "relative isolate overflow-hidden bg-primary/10",
                className,
            )}
        >
            {banner ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={banner}
                    alt=""
                    className={cn(
                        "absolute inset-0 size-full object-cover",
                        imageClassName,
                    )}
                />
            ) : (
                <>
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-accent/30"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute -right-10 -top-14 size-48 rounded-full bg-primary/20 blur-2xl"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute -bottom-12 left-1/4 size-40 rounded-full bg-accent/30 blur-2xl"
                    />
                    <span
                        aria-hidden="true"
                        className="absolute bottom-1 right-4 font-display text-5xl font-bold tracking-tight text-primary/15 sm:text-6xl"
                    >
                        {getInitials(storeName, "S")}
                    </span>
                </>
            )}
        </div>
    );
}
