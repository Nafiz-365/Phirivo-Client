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
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PhirivoMark } from "@/components/common/PhirivoMark";

function GoogleIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
        >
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

            toast.success("Signed in");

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
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 sm:px-6 lg:py-12">
            <div className="w-full max-w-md space-y-6">
                {/* Brand */}
                <div className="text-center">
                    <Link href="/" className="inline-flex items-center gap-3">
                        <PhirivoMark className="size-12" />
                        <span className="font-display text-2xl font-medium text-primary">
                            Phirivo
                        </span>
                    </Link>
                </div>

                <Card className="rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-2xl">
                            Sign in to Phirivo
                        </CardTitle>
                        <CardDescription>
                            Sign in to continue to your dashboard.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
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
                    </CardContent>
                    <CardFooter className="flex-col gap-4">
                        <div className="flex w-full items-center gap-3">
                            <span className="h-px flex-1 bg-border" />
                            <span className="text-xs text-muted-foreground">
                                or
                            </span>
                            <span className="h-px flex-1 bg-border" />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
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
                    </CardFooter>
                    <CardFooter className="justify-center">
                        <p className="text-center text-sm text-muted-foreground">
                            Don&apos;t have an account?{" "}
                            <Link
                                href="/register"
                                className="font-medium text-primary hover:underline"
                            >
                                Create one
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </main>
    );
}
