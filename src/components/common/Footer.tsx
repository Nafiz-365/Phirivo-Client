"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { PhirivoMark } from "./PhirivoMark";

function XLogo({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={className}
            aria-hidden="true"
        >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817-5.967 6.817H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}

export function Footer() {
    const [email, setEmail] = useState("");

    function submitNewsletter(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!email.trim()) return;
        toast.success("You’re on the Phirivo newsletter list.");
        setEmail("");
    }

    return (
        <footer className="mt-auto bg-brand text-brand-foreground">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:px-8">
                <div>
                    <Link
                        href="/"
                        className="flex items-center gap-3"
                        aria-label="Phirivo home"
                    >
                        <PhirivoMark className="size-11" tone="light" />
                        <div>
                            <p className="font-display text-xl font-bold">
                                Phirivo
                            </p>
                            <p className="text-xs text-brand-foreground/70">
                                Give it a second life.
                            </p>
                        </div>
                    </Link>
                    <p className="mt-5 max-w-sm text-sm leading-6 text-brand-foreground/75">
                        Phirivo — the trusted community marketplace for pre-owned
                        goods. Give good things a second life.
                    </p>
                    <div className="mt-5 flex gap-2">
                        <a
                            href="https://x.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Phirivo on X"
                            className="flex size-9 items-center justify-center rounded-full border border-brand-foreground/20 transition hover:bg-brand-foreground/10"
                        >
                            <XLogo className="size-4" />
                        </a>
                        <a
                            href="https://facebook.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Phirivo on Facebook"
                            className="flex size-9 items-center justify-center rounded-full border border-brand-foreground/20 text-xs font-bold transition hover:bg-brand-foreground/10"
                        >
                            f
                        </a>
                        <a
                            href="https://instagram.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Phirivo on Instagram"
                            className="flex size-9 items-center justify-center rounded-full border border-brand-foreground/20 text-xs font-bold transition hover:bg-brand-foreground/10"
                        >
                            ig
                        </a>
                    </div>
                </div>

                <div>
                    <h2 className="font-display text-sm font-bold">Explore</h2>
                    <div className="mt-4 flex flex-col gap-3 text-sm text-brand-foreground/75">
                        <Link className="hover:text-brand-foreground" href="/browse">
                            Browse Listings
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/categories">
                            Categories
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/register">
                            Start Selling
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/dashboard">
                            Dashboard
                        </Link>
                    </div>
                </div>

                <div>
                    <h2 className="font-display text-sm font-bold">Company</h2>
                    <div className="mt-4 flex flex-col gap-3 text-sm text-brand-foreground/75">
                        <Link className="hover:text-brand-foreground" href="/about">
                            About Us
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/contact">
                            Contact
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/terms">
                            Terms
                        </Link>
                        <Link className="hover:text-brand-foreground" href="/privacy">
                            Privacy
                        </Link>
                    </div>
                    <div className="mt-5 space-y-2 text-xs text-brand-foreground/65">
                        <p className="flex items-center gap-2">
                            <Mail className="size-3.5" /> hello@phirivo.com
                        </p>
                        <p className="flex items-center gap-2">
                            <Phone className="size-3.5" /> +880 1700 000000
                        </p>
                        <p className="flex items-center gap-2">
                            <MapPin className="size-3.5" /> Dhaka, Bangladesh
                        </p>
                    </div>
                </div>

                <div>
                    <h2 className="font-display text-sm font-bold">Marketplace notes</h2>
                    <p className="mt-4 text-sm text-brand-foreground/75">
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
                            className="h-10 min-w-0 flex-1 rounded-lg border border-brand-foreground/20 bg-brand-foreground/10 px-3 text-sm text-white outline-none placeholder:text-brand-foreground/50 focus:border-brand-glow"
                            required
                        />
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-brand-glow px-4 text-sm font-bold text-white transition hover:brightness-95"
                        >
                            Join
                        </button>
                    </form>
                </div>
            </div>
            <div className="border-t border-brand-foreground/10">
                <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-brand-foreground/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <p>© 2026 Phirivo. All rights reserved.</p>
                    <p>Good things deserve another turn.</p>
                </div>
            </div>
        </footer>
    );
}
