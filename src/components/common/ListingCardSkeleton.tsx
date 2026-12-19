import { Skeleton } from "@/components/ui/skeleton";

export function ListingCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="h-[15.5rem] space-y-3 p-4">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <div className="flex items-end justify-between pt-8">
                    <Skeleton className="h-8 w-28" />
                    <Skeleton className="h-8 w-24" />
                </div>
            </div>
        </div>
    );
}
