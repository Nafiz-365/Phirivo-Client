"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    CreditCard,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PhirivoMark } from "./PhirivoMark";

const MARKETPLACE_LINKS = [
    { label: "Browse listings", href: "/browse" },
    { label: "Categories", href: "/categories" },
    { label: "Start selling", href: "/register" },
    { label: "Dashboard", href: "/dashboard" },
] as const;

const COMPANY_LINKS = [
    { label: "About us", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Terms of service", href: "/terms" },
    { label: "Privacy policy", href: "/privacy" },
] as const;

export function Footer() {
    const [email, setEmail] = useState("");

    function submitNewsletter(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!email.trim()) return;
        toast.info(
            "Newsletter signup is not available yet. Follow us for updates.",
        );
        setEmail("");
    }

    return (
        <footer className="relative mt-auto overflow-hidden border-t border-primary/20 bg-primary text-primary-foreground">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 -right-28 size-72 rounded-full bg-accent/15 blur-3xl"
            />

            <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.45fr_0.85fr_0.85fr_1.25fr] lg:gap-10">
                    {/* Brand + contact */}
                    <div className="space-y-4">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5"
                            aria-label="Phirivo home"
                        >
                            <PhirivoMark className="size-9" tone="on-brand" />
                            <span className="font-display text-xl font-bold tracking-tight">
                                Phirivo
                            </span>
                        </Link>
                        <p className="max-w-xs text-sm leading-6 text-primary-foreground/75">
                            A community marketplace in Bangladesh giving quality
                            pre-owned goods a second life.
                        </p>
                        <div className="space-y-1.5 text-xs text-primary-foreground/75">
                            <a
                                href="mailto:hello@phirivo.com"
                                className="flex w-fit items-center gap-2 transition-colors hover:text-accent"
                            >
                                <Mail aria-hidden="true" className="size-3.5" />
                                hello@phirivo.com
                            </a>
                            <a
                                href="tel:+8801700000000"
                                className="flex w-fit items-center gap-2 transition-colors hover:text-accent"
                            >
                                <Phone aria-hidden="true" className="size-3.5" />
                                +880 1700 000000
                            </a>
                            <p className="flex items-center gap-2">
                                <MapPin aria-hidden="true" className="size-3.5" />
                                Dhaka, Bangladesh
                            </p>
                        </div>
                    </div>

                    {/* Marketplace links */}
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            Marketplace
                        </h2>
                        <ul className="mt-3.5 space-y-2.5 text-sm">
                            {MARKETPLACE_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="text-primary-foreground/80 transition-colors hover:text-primary-foreground"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Company links */}
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            Company
                        </h2>
                        <ul className="mt-3.5 space-y-2.5 text-sm">
                            {COMPANY_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="text-primary-foreground/80 transition-colors hover:text-primary-foreground"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Newsletter */}
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            Marketplace notes
                        </h2>
                        <p className="mt-3.5 text-sm leading-6 text-primary-foreground/75">
                            Fresh picks and community updates — no spam.
                        </p>
                        <form
                            onSubmit={submitNewsletter}
                            className="mt-3.5 flex gap-2"
                            aria-label="Newsletter signup"
                        >
                            <input
                                type="email"
                                suppressHydrationWarning
                                value={email}
                                onChange={(event) =>
                                    setEmail(event.target.value)
                                }
                                placeholder="Email address"
                                aria-label="Email address"
                                className="h-10 min-w-0 flex-1 rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 px-3 text-sm text-primary-foreground outline-none placeholder:text-primary-foreground/50 focus:border-accent focus:ring-2 focus:ring-accent/25"
                                required
                            />
                            <button
                                type="submit"
                                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
                            >
                                Join
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            </button>
                        </form>

                        <a
                            href="https://x.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Follow Phirivo on X"
                            className="mt-4 inline-flex h-8 items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/5 px-3 text-xs font-medium text-primary-foreground/85 transition-colors hover:border-accent/60 hover:text-primary-foreground"
                        >
                            <span
                                aria-hidden="true"
                                className="font-sans font-bold"
                            >
                                𝕏
                            </span>
                            Follow on X
                        </a>
                    </div>
                </div>
            </div>

            {/* Bottom bar */}
            <div className="border-t border-primary-foreground/15">
                <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 text-xs text-primary-foreground/70 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <p>© 2026 Phirivo. All rights reserved.</p>
                    <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck
                                aria-hidden="true"
                                className="size-3.5 text-accent"
                            />
                            Verified sellers
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <CreditCard
                                aria-hidden="true"
                                className="size-3.5 text-accent"
                            />
                            Stripe BDT checkout
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
