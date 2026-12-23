"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
    ArrowUpRight,
    Clock,
    Mail,
    MapPin,
    MessageSquareText,
    Phone,
    Send,
    ShieldCheck,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CONTACT_CHANNELS = [
    {
        icon: Mail,
        label: "Email",
        value: "hello@phirivo.com",
        hint: "Best for order or seller inquiries",
        href: "mailto:hello@phirivo.com",
    },
    {
        icon: Phone,
        label: "Phone",
        value: "+880 1700 000000",
        hint: "Sat – Thu, 10:00 AM – 6:00 PM BST",
        href: "tel:+8801700000000",
    },
    {
        icon: MapPin,
        label: "Office",
        value: "Dhaka, Bangladesh",
        hint: "Serving buyers & sellers nationwide",
        href: undefined,
    },
    {
        icon: Clock,
        label: "Response time",
        value: "Within 24 hours",
        hint: "For verified account & listing reviews",
        href: undefined,
    },
] as const;

const QUICK_LINKS = [
    { label: "Browse listings", href: "/browse" },
    { label: "About Phirivo", href: "/about" },
    { label: "Terms of service", href: "/terms" },
    { label: "Privacy policy", href: "/privacy" },
] as const;

export default function ContactPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (
            !name.trim() ||
            !email.trim() ||
            !subject.trim() ||
            message.trim().length < 10
        ) {
            toast.error("Please fill in all fields (message at least 10 characters).");
            return;
        }
        toast.info(
            "Direct form sending is not connected yet. Please email hello@phirivo.com.",
        );
    }

    return (
        <MotionConfig reducedMotion="user">
            <main className="min-h-[75vh] overflow-x-clip bg-background">
                {/* Branded hero band */}
                <section className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: EASE_OUT }}
                            className="max-w-2xl"
                        >
                            <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3.5 py-1 text-xs font-medium text-primary-foreground/95 sm:text-sm">
                                <span
                                    aria-hidden="true"
                                    className="size-1.5 rounded-full bg-accent"
                                />
                                Support &amp; inquiries
                            </p>
                            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">
                                Talk to <span className="text-accent">Phirivo</span>
                            </h1>
                            <p className="mt-4 max-w-xl text-sm leading-7 text-primary-foreground/85 sm:text-base">
                                Have a question about an order, seller
                                verification, or a listing? Reach out and our
                                team will be happy to help.
                            </p>
                        </motion.div>
                    </div>
                </section>

                {/* Main contact grid */}
                <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
                    <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
                        {/* Left column: channels + quick links */}
                        <div className="space-y-6">
                            <StaggerContainer className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
                                {CONTACT_CHANNELS.map(
                                    ({ icon: Icon, label, value, hint, href }) => (
                                        <StaggerItem
                                            key={label}
                                            whileHover={{ y: -2 }}
                                            transition={{
                                                type: "spring",
                                                stiffness: 350,
                                                damping: 25,
                                            }}
                                            className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/30 sm:p-5"
                                        >
                                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                                <Icon
                                                    aria-hidden="true"
                                                    className="size-5"
                                                    strokeWidth={1.75}
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    {label}
                                                </p>
                                                {href ? (
                                                    <a
                                                        href={href}
                                                        className="mt-0.5 block truncate font-display text-base font-semibold text-foreground transition-colors hover:text-primary"
                                                    >
                                                        {value}
                                                    </a>
                                                ) : (
                                                    <p className="mt-0.5 truncate font-display text-base font-semibold text-foreground">
                                                        {value}
                                                    </p>
                                                )}
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    {hint}
                                                </p>
                                            </div>
                                        </StaggerItem>
                                    ),
                                )}
                            </StaggerContainer>

                            <Reveal>
                                <div className="rounded-2xl border border-border bg-muted/40 p-5">
                                    <p className="flex items-center gap-2 font-display text-sm font-semibold">
                                        <ShieldCheck
                                            aria-hidden="true"
                                            className="size-4 text-primary"
                                        />
                                        Helpful links
                                    </p>
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        {QUICK_LINKS.map((link) => (
                                            <Link
                                                key={link.href}
                                                href={link.href}
                                                className="inline-flex items-center justify-between gap-1 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/35 hover:text-primary"
                                            >
                                                <span className="truncate">
                                                    {link.label}
                                                </span>
                                                <ArrowUpRight
                                                    aria-hidden="true"
                                                    className="size-3.5 shrink-0 text-muted-foreground"
                                                />
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            </Reveal>
                        </div>

                        {/* Right column: message form */}
                        <Reveal x={16} y={0} delay={0.08}>
                            <div className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
                                <div className="flex items-center gap-3">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-primary">
                                        <MessageSquareText
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </span>
                                    <div>
                                        <h2 className="font-display text-xl font-bold">
                                            Send us a message
                                        </h2>
                                        <p className="text-xs text-muted-foreground sm:text-sm">
                                            Share a few details and we&apos;ll
                                            point you in the right direction.
                                        </p>
                                    </div>
                                </div>

                                <form
                                    onSubmit={handleSubmit}
                                    className="mt-6 space-y-4"
                                >
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="contact-name"
                                                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                            >
                                                Your name
                                            </label>
                                            <Input
                                                id="contact-name"
                                                value={name}
                                                onChange={(event) =>
                                                    setName(event.target.value)
                                                }
                                                placeholder="Full name"
                                                className="h-11 rounded-xl"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="contact-email"
                                                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                            >
                                                Email address
                                            </label>
                                            <Input
                                                id="contact-email"
                                                type="email"
                                                suppressHydrationWarning
                                                value={email}
                                                onChange={(event) =>
                                                    setEmail(event.target.value)
                                                }
                                                placeholder="you@example.com"
                                                className="h-11 rounded-xl"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="contact-subject"
                                            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                        >
                                            Subject
                                        </label>
                                        <Input
                                            id="contact-subject"
                                            value={subject}
                                            onChange={(event) =>
                                                setSubject(event.target.value)
                                            }
                                            placeholder="Order issue, seller application, general question..."
                                            className="h-11 rounded-xl"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="contact-message"
                                            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                        >
                                            Message
                                        </label>
                                        <Textarea
                                            id="contact-message"
                                            value={message}
                                            onChange={(event) =>
                                                setMessage(event.target.value)
                                            }
                                            placeholder="How can we help?"
                                            className="min-h-36 rounded-xl"
                                            required
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        size="lg"
                                        className="h-11 w-full rounded-xl font-semibold"
                                    >
                                        <Send
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                        Send message
                                    </Button>

                                    <p className="text-center text-xs text-muted-foreground">
                                        For urgent account issues, email{" "}
                                        <a
                                            href="mailto:hello@phirivo.com"
                                            className="font-semibold text-primary underline-offset-4 hover:underline"
                                        >
                                            hello@phirivo.com
                                        </a>{" "}
                                        directly.
                                    </p>
                                </form>
                            </div>
                        </Reveal>
                    </div>
                </section>
            </main>
        </MotionConfig>
    );
}
