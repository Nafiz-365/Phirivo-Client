import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
    return (
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-glow">
                About Phirivo
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold">
                A trusted second life for good things.
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
                Phirivo is a community marketplace for pre-owned goods. We
                organize local buying and selling around verified sellers,
                moderated listings, transparent reviews, and secure payments.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                    ["Verified", "Seller approval and account moderation"],
                    ["Responsible", "Listings reviewed before publishing"],
                    ["Community", "Reviews support trust and accountability"],
                ].map(([title, text]) => (
                    <div key={title} className="rounded-xl border border-border p-5">
                        <h2 className="font-display font-bold">{title}</h2>
                        <p className="mt-2 text-sm text-muted-foreground">{text}</p>
                    </div>
                ))}
            </div>
            <Button
                nativeButton={false}
                render={<Link href="/browse" />}
                className="mt-8"
            >
                Explore Listings
            </Button>
        </main>
    );
}
