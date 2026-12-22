import { Skeleton } from "@/components/ui/skeleton";

export function ListingCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <Skeleton className="aspect-square w-full rounded-none sm:aspect-4/3" />
            <div className="space-y-2 p-2.5 sm:space-y-2.5 sm:p-4">
                <Skeleton className="h-3 w-16 sm:w-20" />
                <Skeleton className="h-4 w-full sm:h-5" />
                <Skeleton className="h-4 w-2/3 sm:h-5" />
                <div className="flex items-end justify-between pt-2 sm:pt-3">
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-20 sm:h-6 sm:w-24" />
                        <Skeleton className="h-3 w-16 sm:w-20" />
                    </div>
                    <Skeleton className="hidden size-8 rounded-full sm:block" />
                </div>
            </div>
        </div>
    );
}
