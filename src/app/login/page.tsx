"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { getSafeCallbackPath } from "@/lib/safe-redirect";
import { roleRedirectPath } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhirivoMark } from "@/components/common/PhirivoMark";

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

    // Safety net: if user arrives at /login while already signed in
    // (e.g., clicked a stale bookmark), send them to their dashboard.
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

    return (
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
            <div className="w-full max-w-md space-y-8">
                {/* Brand */}
                <div className="text-center">
                    <Link href="/" className="inline-flex items-center gap-3">
                        <PhirivoMark className="size-12" />
                        <span className="font-display text-2xl font-bold tracking-tight text-primary">
                            Phirivo
                        </span>
                    </Link>
                </div>

                {/* Card */}
                <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold tracking-tight">
                            Welcome back
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Sign in to continue to your dashboard.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium"
                            >
                                Email
                            </label>
                            <Input
                                id="email"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                disabled={isSubmitting}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    placeholder="Your password"
                                    disabled={isSubmitting}
                                    required
                                    className="pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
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
                            disabled={isSubmitting}
                            className="h-10 w-full"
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
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/register"
                            className="font-medium text-primary hover:underline"
                        >
                            Create one
                        </Link>
                    </p>
                </div>
            </div>
        </main>
    );
}
