import Link from "next/link";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export const metadata = {
    title: "Unauthorized",
    robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
            <div className="w-full max-w-md space-y-6 text-center">
                <Link href="/" className="inline-flex items-center gap-3">
                    <PhirivoMark className="size-12" />
                    <span className="font-display text-2xl font-bold tracking-tight text-primary">
                        Phirivo
                    </span>
                </Link>

                <div className="flex size-20 items-center justify-center rounded-full bg-destructive/10 mx-auto">
                    <ShieldAlert className="size-10 text-destructive" />
                </div>

                <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Error 403
                    </p>
                    <h1 className="font-display text-3xl font-bold tracking-tight">
                        Access denied
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Your account doesn&apos;t have permission to view this
                        page. If you think this is a mistake, contact support.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Link
                        href="/"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        <Home className="size-4" />
                        Go home
                    </Link>
                    <Link
                        href="/browse"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-medium transition-colors hover:bg-muted"
                    >
                        <ArrowLeft className="size-4" />
                        Browse listings
                    </Link>
                </div>
            </div>
        </main>
    );
}
