"use client";

import Link from "next/link";
import { ArrowRight, Mail, MapPin } from "lucide-react";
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
] as const;

export function Footer() {
    return (
        <footer className="mt-auto overflow-hidden bg-primary text-primary-foreground">
            <div className="mx-auto max-w-7xl px-4 pb-3 pt-6 sm:px-6 sm:pb-4 sm:pt-8 lg:px-8">
                <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-[1.35fr_0.8fr_0.8fr] sm:gap-x-12">
                    <div className="col-span-2 sm:col-span-1">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5"
                            aria-label="Phirivo home"
                        >
                            <PhirivoMark
                                className="size-9"
                                tone="on-brand"
                            />
                            <span className="font-display text-lg font-semibold">
                                Phirivo
                            </span>
                        </Link>
                        <p className="mt-3 max-w-sm text-sm leading-6 text-primary-foreground/75">
                            A Bangladesh marketplace for quality pre-owned
                            goods.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-primary-foreground/75">
                            <a
                                href="mailto:hello@phirivo.com"
                                className="flex w-fit items-center gap-1.5 transition-colors hover:text-primary-foreground"
                            >
                                <Mail
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                                hello@phirivo.com
                            </a>
                            <p className="flex items-center gap-1.5">
                                <MapPin
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                                Dhaka, Bangladesh
                            </p>
                        </div>
                    </div>

                    <nav aria-label="Marketplace">
                        <h2 className="text-sm font-semibold">Marketplace</h2>
                        <ul className="mt-3 space-y-2 text-sm text-primary-foreground/75">
                            {MARKETPLACE_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="transition-colors hover:text-accent"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <nav aria-label="Company">
                        <h2 className="text-sm font-semibold">Company</h2>
                        <ul className="mt-3 space-y-2 text-sm text-primary-foreground/75">
                            {COMPANY_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        className="transition-colors hover:text-accent"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>

                <div className="mt-4 flex justify-end lg:mt-6">
                    <div className="flex w-full flex-col gap-3 rounded-2xl border border-primary-foreground/20 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 lg:max-w-3xl">
                        <div className="flex items-center gap-3">
                            <PhirivoMark
                                className="size-9"
                                tone="on-brand"
                            />
                            <div>
                                <p className="text-sm font-medium">
                                    Pass good things along
                                </p>
                                <p className="mt-1 text-xs leading-5 text-primary-foreground/70">
                                    Browse finds or list an item.
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/browse"
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                            >
                                Browse listings
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex h-11 items-center justify-center rounded-lg text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                            >
                                Start selling
                            </Link>
                        </div>
                    </div>
                </div>

                <div
                    aria-hidden="true"
                    className="mt-4 overflow-hidden font-display text-[clamp(3.5rem,12vw,10rem)] font-normal leading-[0.85] tracking-[-0.075em] text-primary-foreground"
                >
                    <span className="block whitespace-nowrap">Phirivo</span>
                </div>

                <div className="mt-3 flex flex-col gap-3 border-t border-primary-foreground/15 pt-3 text-xs text-primary-foreground/70 sm:flex-row sm:items-center sm:justify-between">
                    <p>© 2026 Phirivo. All rights reserved.</p>
                    <nav aria-label="Legal" className="flex items-center gap-5">
                        <Link
                            href="/privacy"
                            className="transition-colors hover:text-primary-foreground"
                        >
                            Privacy policy
                        </Link>
                        <Link
                            href="/terms"
                            className="transition-colors hover:text-primary-foreground"
                        >
                            Terms of service
                        </Link>
                    </nav>
                </div>
            </div>
        </footer>
    );
}
