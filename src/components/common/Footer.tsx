"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { PhirivoMark } from "./PhirivoMark";

export function Footer() {
    const [email, setEmail] = useState("");

    function submitNewsletter(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!email.trim()) return;
        toast.error("Newsletter signup is unavailable. Try again later.");
    }

    return (
        <footer className="mt-auto bg-muted text-foreground">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:px-8">
                <div>
                    <Link
                        href="/"
                        className="flex items-center gap-3"
                        aria-label="Phirivo home"
                    >
                        <PhirivoMark className="size-11" />
                        <div>
                            <p className="font-display text-xl font-semibold">
                                Phirivo
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Give it a second life.
                            </p>
                        </div>
                    </Link>
                    <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
                        Phirivo is a community marketplace for pre-owned
                        goods. Give good things a second life.
                    </p>
                </div>

                <div>
                    <h2 className="font-display text-sm font-semibold">Explore</h2>
                    <div className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground">
                        <Link className="hover:text-primary" href="/browse">
                            Browse listings
                        </Link>
                        <Link className="hover:text-primary" href="/assistant">
                            AI shopping assistant
                        </Link>
                        <Link className="hover:text-primary" href="/categories">
                            Categories
                        </Link>
                        <Link className="hover:text-primary" href="/register">
                            Start selling
                        </Link>
                        <Link className="hover:text-primary" href="/dashboard">
                            Dashboard
                        </Link>
                    </div>
                </div>

                <div>
                    <h2 className="font-display text-sm font-semibold">Company</h2>
                    <div className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground">
                        <Link className="hover:text-primary" href="/about">
                            About us
                        </Link>
                        <Link className="hover:text-primary" href="/contact">
                            Contact
                        </Link>
                        <Link className="hover:text-primary" href="/terms">
                            Terms
                        </Link>
                        <Link className="hover:text-primary" href="/privacy">
                            Privacy
                        </Link>
                    </div>
                    <div className="mt-5 space-y-2 text-xs text-muted-foreground">
                        <p className="flex items-center gap-2">
                            <Mail className="size-3.5" /> hello@phirivo.com
                        </p>
                        <p className="flex items-center gap-2">
                            <Phone className="size-3.5" /> +880 1700 000000
                        </p>
                        <p className="flex items-center gap-2">
                            <MapPin className="size-3.5" /> Dhaka, Bangladesh
                        </p>
                        <a
                            href="https://x.com"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center gap-2 rounded-lg border border-border px-3 transition-colors hover:border-primary/40 hover:text-primary"
                            aria-label="Phirivo on X"
                        >
                            <span aria-hidden="true" className="font-sans font-bold">𝕏</span>
                            Follow on X
                        </a>
                    </div>
                </div>

                <div>
                    <h2 className="font-display text-sm font-semibold">Marketplace notes</h2>
                    <p className="mt-4 text-sm text-muted-foreground">
                        Get product picks and community updates.
                    </p>
                    <form
                        onSubmit={submitNewsletter}
                        className="mt-4 flex gap-2"
                        aria-label="Newsletter signup"
                    >
                        <input
                            type="email"
                            suppressHydrationWarning
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Email address"
                            aria-label="Email address"
                            className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                            required
                        />
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            Join
                        </button>
                    </form>
                </div>
            </div>
            <div className="border-t border-border">
                <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <p>© 2026 Phirivo. All rights reserved.</p>
                    <p>Good things deserve another turn.</p>
                </div>
            </div>
        </footer>
    );
}
