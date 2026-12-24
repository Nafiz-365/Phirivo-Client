"use client";

import { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
    ArrowLeft,
    BadgeCheck,
    CreditCard,
    Eye,
    EyeOff,
    Loader2,
    ShieldCheck,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { getSafeCallbackPath } from "@/lib/safe-redirect";
import { roleRedirectPath } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhirivoMark } from "@/components/common/PhirivoMark";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TRUST_POINTS = [
    {
        icon: BadgeCheck,
        text: "Verified community sellers across Bangladesh",
    },
    {
        icon: ShieldCheck,
        text: "Listings moderated before they go live",
    },
    {
        icon: CreditCard,
        text: "Secure BDT checkout powered by Stripe",
    },
] as const;

function GoogleIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
            <path
                fill="#4285F4"
                d="M21.6 12.227c0-.709-.064-1.391-.182-2.045H12v3.868h5.382a4.6 4.6 0 0 1-1.996 3.018v2.51h3.232c1.891-1.742 2.982-4.309 2.982-7.351z"
            />
            <path
                fill="#34A853"
                d="M12 22c2.7 0 4.964-.895 6.618-2.422l-3.232-2.51c-.895.6-2.04.955-3.386.955-2.608 0-4.818-1.762-5.609-4.131H3.063v2.59A9.996 9.996 0 0 0 12 22z"
            />
            <path
                fill="#FBBC05"
                d="M6.391 13.892A6.009 6.009 0 0 1 6.077 12c0-.657.113-1.295.314-1.892V7.518H3.063A9.996 9.996 0 0 0 2 12c0 1.612.386 3.14 1.063 4.482l3.328-2.59z"
            />
            <path
                fill="#EA4335"
                d="M12 5.977c1.468 0 2.786.505 3.823 1.491l2.869-2.869C16.96 2.995 14.696 2 12 2a9.996 9.996 0 0 0-8.937 5.518l3.328 2.59C7.182 7.739 9.392 5.977 12 5.977z"
            />
        </svg>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={null}>
            <LoginContent />
        </Suspense>
    );
}

function LoginContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = getSafeCallbackPath(searchParams.get("callbackUrl"));
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

    useEffect(() => {
        if (isAuthenticated && user && !authLoading && !isSubmitting) {
            router.replace(callbackUrl ?? roleRedirectPath(user));
        }
    }, [isAuthenticated, user, authLoading, isSubmitting, callbackUrl, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password) {
            toast.error("Please enter your email and password.");
            return;
        }

        setIsSubmitting(true);
        try {
            const { data, error } = await authClient.signIn.email({
                email: email.trim().toLowerCase(),
                password,
            });

            if (error) {
                toast.error(error.message || "Invalid email or password.");
                return;
            }

            const signedIn = data?.user as
                | { role?: string; sellerStatus?: string; isBanned?: boolean }
                | undefined;

            if (signedIn?.isBanned === true) {
                await authClient.signOut();
                toast.error("Your account has been banned.");
                return;
            }

            toast.success("Welcome back!");

            const dest =
                callbackUrl ??
                roleRedirectPath({
                    role: signedIn?.role,
                    sellerStatus: signedIn?.sellerStatus,
                });

            router.replace(dest);
        } catch {
            toast.error("Login failed. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setIsGoogleSubmitting(true);
        try {
            const { error } = await authClient.signIn.social({
                provider: "google",
                callbackURL: callbackUrl ?? "/dashboard",
            });
            if (error) {
                toast.error(
                    error.message || "Google sign-in failed. Please try again.",
                );
            }
        } catch {
            toast.error("Google sign-in failed. Please try again.");
        } finally {
            setIsGoogleSubmitting(false);
        }
    };

    return (
        <MotionConfig reducedMotion="user">
            <main className="grid min-h-svh overflow-x-clip bg-background lg:grid-cols-[0.95fr_1.05fr]">
                {/* Left branded visual panel (desktop) */}
                <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex xl:p-14">
                    <Image
                        src="/images/phirivo-clothing-racks.jpg"
                        alt=""
                        fill
                        sizes="50vw"
                        className="object-cover opacity-20"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-linear-to-br from-primary/95 via-primary/90 to-primary/80"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-accent/20 blur-3xl"
                    />

                    <div className="relative z-10 flex items-center justify-between">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-3"
                        >
                            <PhirivoMark
                                className="size-10"
                                tone="on-brand"
                                animated
                            />
                            <span className="font-display text-2xl font-bold tracking-tight">
                                Phirivo
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3.5 py-1.5 text-xs font-medium text-primary-foreground/90 backdrop-blur-sm transition-colors hover:bg-primary-foreground/20"
                        >
                            <ArrowLeft
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Marketplace
                        </Link>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease: EASE_OUT }}
                        className="relative z-10 max-w-md space-y-6"
                    >
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                                Welcome back
                            </p>
                            <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
                                Good things, ready for another life.
                            </h1>
                            <p className="mt-4 text-sm leading-6 text-primary-foreground/80 xl:text-base">
                                Sign in to track orders, check your saved
                                wishlist, or manage your seller listings in one
                                calm place.
                            </p>
                        </div>

                        <ul className="space-y-3 border-t border-primary-foreground/15 pt-6">
                            {TRUST_POINTS.map(({ icon: Icon, text }) => (
                                <li
                                    key={text}
                                    className="flex items-center gap-3 text-sm text-primary-foreground/90"
                                >
                                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-foreground/10 text-accent">
                                        <Icon
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </motion.div>

                    <p className="relative z-10 text-xs text-primary-foreground/60">
                        © {new Date().getFullYear()} Phirivo · Bangladesh
                        community marketplace
                    </p>
                </aside>

                {/* Right form panel */}
                <section className="flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-10 lg:px-12">
                    {/* Mobile top bar */}
                    <div className="flex items-center justify-between lg:hidden">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5"
                        >
                            <PhirivoMark className="size-9" animated />
                            <span className="font-display text-xl font-bold text-primary">
                                Phirivo
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <ArrowLeft
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Back
                        </Link>
                    </div>

                    <div className="mx-auto my-auto w-full max-w-md py-8 lg:py-0">
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: EASE_OUT }}
                            className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8"
                        >
                            <div>
                                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                                    Sign in
                                </h2>
                                <p className="mt-1.5 text-sm text-muted-foreground">
                                    Enter your account details to continue.
                                </p>
                            </div>

                            {/* Google OAuth quick option */}
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-6 h-11 w-full rounded-xl font-medium"
                                disabled={isSubmitting || isGoogleSubmitting}
                                onClick={() => void handleGoogleSignIn()}
                            >
                                {isGoogleSubmitting ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <GoogleIcon />
                                )}
                                Continue with Google
                            </Button>

                            <div className="my-5 flex items-center gap-3">
                                <span className="h-px flex-1 bg-border" />
                                <span className="text-xs font-medium text-muted-foreground">
                                    or with email
                                </span>
                                <span className="h-px flex-1 bg-border" />
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="email"
                                        className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                    >
                                        Email address
                                    </label>
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        suppressHydrationWarning
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        placeholder="you@example.com"
                                        disabled={isSubmitting}
                                        required
                                        className="h-11 rounded-xl"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="password"
                                        className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                                    >
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(e) =>
                                                setPassword(e.target.value)
                                            }
                                            placeholder="Enter your password"
                                            disabled={isSubmitting}
                                            required
                                            className="h-11 rounded-xl pr-11"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                            aria-label={
                                                showPassword
                                                    ? "Hide password"
                                                    : "Show password"
                                            }
                                        >
                                            {showPassword ? (
                                                <EyeOff className="size-4" />
                                            ) : (
                                                <Eye className="size-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={
                                        isSubmitting || isGoogleSubmitting
                                    }
                                    className="mt-2 h-11 w-full rounded-xl font-semibold"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="size-4 animate-spin" />
                                            Signing in...
                                        </>
                                    ) : (
                                        "Sign in"
                                    )}
                                </Button>
                            </form>

                            <p className="mt-6 text-center text-sm text-muted-foreground">
                                New to Phirivo?{" "}
                                <Link
                                    href="/register"
                                    className="font-semibold text-primary underline-offset-4 hover:underline"
                                >
                                    Create an account
                                </Link>
                            </p>
                        </motion.div>

                        <p className="mt-5 text-center text-xs text-muted-foreground">
                            By signing in, you agree to our{" "}
                            <Link
                                href="/terms"
                                className="underline underline-offset-2 hover:text-foreground"
                            >
                                Terms
                            </Link>{" "}
                            and{" "}
                            <Link
                                href="/privacy"
                                className="underline underline-offset-2 hover:text-foreground"
                            >
                                Privacy Policy
                            </Link>
                            .
                        </p>
                    </div>

                    <div className="hidden h-4 lg:block" aria-hidden="true" />
                </section>
            </main>
        </MotionConfig>
    );
}
