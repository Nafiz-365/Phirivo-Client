import Link from "next/link";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ShopNotFound() {
    return (
        <main className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Store aria-hidden="true" className="size-5" />
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold">
                Shop not found
            </h1>
            <p className="mt-2 text-muted-foreground">
                This shop may be unavailable or the link is incorrect.
            </p>
            <Button
                nativeButton={false}
                className="mt-6 rounded-xl"
                render={<Link href="/browse" />}
            >
                Browse listings
            </Button>
        </main>
    );
}
