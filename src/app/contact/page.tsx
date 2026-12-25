"use client";

import { useState, type FormEvent } from "react";
import {
    AlertCircle,
    ArrowUpRight,
    Clock,
    Mail,
    MessageSquareText,
    Phone,
    Send,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhirivoMark } from "@/components/common/PhirivoMark";
import {
    Reveal,
    StaggerContainer,
    StaggerItem,
} from "@/components/common/MotionPrimitives";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CONTACT_EMAIL = "hello@phirivo.com";

const CONTACT_CHANNELS = [
    {
        icon: Mail,
        label: "Email",
        value: CONTACT_EMAIL,
        hint: "For orders, listings, and account help",
        href: `mailto:${CONTACT_EMAIL}`,
    },
    {
        icon: Phone,
        label: "Phone",
        value: "+880 1700 000000",
        hint: "Sat – Thu, 10:00 AM – 6:00 PM BST",
        href: "tel:+8801700000000",
    },
    {
        icon: Clock,
        label: "Response time",
        value: "Within 24 hours",
        hint: "Typical reply time for support requests",
        href: undefined,
    },
] as const;

export default function ContactPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState<string | null>(null);

    function clearError() {
        if (error) setError(null);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedSubject = subject.trim();
        const trimmedMessage = message.trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !trimmedName ||
            !emailPattern.test(trimmedEmail) ||
            !trimmedSubject ||
            trimmedMessage.length < 10
        ) {
            setError(
                "Please enter your name, a valid email, a subject, and a message of at least 10 characters.",
            );
            return;
        }

        setError(null);
        const body = `From: ${trimmedName} <${trimmedEmail}>\n\n${trimmedMessage}`;
        const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(trimmedSubject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoUrl;
        toast.info("Opening your email app with the message ready to send.");
    }

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-[75vh] overflow-x-clip bg-background">
                {/* Branded hero */}
                <section
                    aria-labelledby="contact-hero-heading"
                    className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground"
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-accent/15 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-28 -left-20 size-64 rounded-full bg-accent/10 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
                        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.45, ease: EASE_OUT }}
                            >
                                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/70">
                                    <span
                                        aria-hidden="true"
                                        className="h-px w-5 bg-accent"
                                    />
                                    Support &amp; inquiries
                                </p>
                                <h1
                                    id="contact-hero-heading"
                                    className="mt-2.5 max-w-xl font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]"
                                >
                                    Talk to{" "}
                                    <span className="text-accent">
                                        Phirivo
                                    </span>
                                </h1>
                                <p className="mt-5 max-w-xl text-sm leading-7 text-primary-foreground/85 sm:text-base sm:leading-8">
                                    Have a question about an order, seller
                                    verification, or a listing? Reach out and
                                    we&apos;ll get back to you.
                                </p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{
                                    duration: 0.55,
                                    delay: 0.12,
                                    ease: EASE_OUT,
                                }}
                                className="hidden lg:flex lg:justify-end"
                            >
                                <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-6 shadow-2xl shadow-foreground/20 backdrop-blur-sm">
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-accent/20 blur-2xl"
                                    />
                                    <div className="relative flex items-center gap-4">
                                        <span className="grid size-16 shrink-0 place-items-center rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10">
                                            <PhirivoMark
                                                tone="on-brand"
                                                className="size-10"
                                            />
                                        </span>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/70">
                                                Phirivo Support
                                            </p>
                                            <p className="mt-1 font-display text-xl font-bold leading-snug">
                                                A real person reads every
                                                message.
                                            </p>
                                        </div>
                                    </div>
                                    <p className="relative mt-5 text-sm leading-6 text-primary-foreground/75">
                                        No bots, no runaround — just clear help
                                        when you need it.
                                    </p>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Contact options + message form */}
                <section
                    aria-label="Contact options and message form"
                    className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16"
                >
                    <div className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
                        <div>
                            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">
                                Contact options
                            </h2>
                            <StaggerContainer className="mt-4 grid gap-3.5">
                                {CONTACT_CHANNELS.map(
                                    ({ icon: Icon, label, value, hint, href }) => {
                                        const content = (
                                            <>
                                                <span
                                                    aria-hidden="true"
                                                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                                                >
                                                    <Icon
                                                        className="size-5"
                                                        strokeWidth={1.75}
                                                    />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                        {label}
                                                    </span>
                                                    <span className="mt-0.5 block truncate font-display text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                                                        {value}
                                                    </span>
                                                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                                                        {hint}
                                                    </span>
                                                </span>
                                                {href && (
                                                    <ArrowUpRight
                                                        aria-hidden="true"
                                                        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                                                    />
                                                )}
                                            </>
                                        );

                                        return (
                                            <StaggerItem key={label}>
                                                {href ? (
                                                    <a
                                                        href={href}
                                                        className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:p-5"
                                                    >
                                                        {content}
                                                    </a>
                                                ) : (
                                                    <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
                                                        {content}
                                                    </div>
                                                )}
                                            </StaggerItem>
                                        );
                                    },
                                )}
                            </StaggerContainer>
                        </div>

                        <Reveal delay={0.08}>
                            <div className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
                                <div className="flex items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-primary"
                                    >
                                        <MessageSquareText
                                            className="size-5"
                                            strokeWidth={1.75}
                                        />
                                    </span>
                                    <div>
                                        <h2 className="font-display text-xl font-bold">
                                            Send us a message
                                        </h2>
                                        <p className="text-xs text-muted-foreground sm:text-sm">
                                            Share a few details and we&apos;ll
                                            take it from there.
                                        </p>
                                    </div>
                                </div>

                                <form
                                    noValidate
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
                                                onChange={(event) => {
                                                    setName(event.target.value);
                                                    clearError();
                                                }}
                                                placeholder="Full name"
                                                autoComplete="name"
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
                                                onChange={(event) => {
                                                    setEmail(
                                                        event.target.value,
                                                    );
                                                    clearError();
                                                }}
                                                placeholder="you@example.com"
                                                autoComplete="email"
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
                                            onChange={(event) => {
                                                setSubject(event.target.value);
                                                clearError();
                                            }}
                                            placeholder="What is this about?"
                                            autoComplete="off"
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
                                            onChange={(event) => {
                                                setMessage(event.target.value);
                                                clearError();
                                            }}
                                            placeholder="Tell us what happened so we can help."
                                            className="min-h-36 rounded-xl"
                                            required
                                        />
                                    </div>

                                    {error && (
                                        <div
                                            id="contact-form-error"
                                            role="alert"
                                            className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
                                        >
                                            <AlertCircle
                                                aria-hidden="true"
                                                className="mt-0.5 size-4 shrink-0"
                                            />
                                            <p>{error}</p>
                                        </div>
                                    )}

                                    <Button
                                        type="submit"
                                        size="lg"
                                        className="h-11 w-full rounded-xl font-semibold"
                                    >
                                        <Send
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                        Open email draft
                                    </Button>

                                    <p className="text-center text-xs leading-5 text-muted-foreground">
                                        This opens your email app with your
                                        message ready to send.
                                    </p>
                                </form>
                            </div>
                        </Reveal>
                    </div>
                </section>
            </div>
        </MotionConfig>
    );
}
