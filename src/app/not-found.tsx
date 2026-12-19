import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function NotFound() {
    return (
        <section className="flex min-h-[calc(100vh-16rem)] items-center justify-center px-4 py-16">
            <div className="mx-auto max-w-xl text-center">
                <Link
                    href="/"
                    className="inline-flex items-center gap-3"
                    aria-label="Phirivo home"
                >
                    <PhirivoMark className="size-12" />
                    <span className="font-display text-2xl font-medium text-primary">
                        Phirivo
                    </span>
                </Link>
                <p className="mt-6 text-sm font-medium tracking-normal text-primary">
                    Error 404
                </p>
                <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl sm:tracking-tight">
                    Page Not Found
                </h1>
                <p className="mx-auto mt-4 max-w-md text-muted-foreground">
                    This item may have moved, but there are plenty of good things
                    ready for a second life.
                </p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                        href="/"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold transition hover:border-primary/30 hover:bg-muted"
                    >
                        <ArrowLeft className="size-4" />
                        Return Home
                    </Link>
                    <Link
                        href="/browse"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                    >
                        <Search className="size-4" />
                        Browse Listings
                    </Link>
                </div>
            </div>
        </section>
    );
}
