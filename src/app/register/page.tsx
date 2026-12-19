"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShoppingBag, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { roleRedirectPath } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function RegisterPage() {
    return (
        <Suspense fallback={null}>
            <RegisterContent />
        </Suspense>
    );
}

function RegisterContent() {
    const router = useRouter();

    const [role, setRole] = useState<"user" | "seller">("user");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [businessName, setBusinessName] = useState("");
    const [businessDescription, setBusinessDescription] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const validate = (): string | null => {
        if (!name.trim()) return "Name is required.";
        if (!email.trim()) return "Email is required.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return "Please enter a valid email address.";
        }
        if (password.length < 6) {
            return "Password must be at least 6 characters.";
        }
        if (!/[A-Z]/.test(password)) {
            return "Password must include an uppercase letter.";
        }
        if (!/[a-z]/.test(password)) {
            return "Password must include a lowercase letter.";
        }
        if (password !== confirmPassword) {
            return "Passwords do not match.";
        }
        if (role === "seller") {
            if (!businessName.trim()) {
                return "Business name is required for sellers.";
            }
            if (!businessDescription.trim()) {
                return "Business description is required for sellers.";
            }
        }
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const err = validate();
        if (err) {
            toast.error(err);
            return;
        }

        setIsSubmitting(true);
        try {
            const base = {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
            };

            // Ternary keeps each call site fully typed — TypeScript verifies
            // the exact object shape for each branch (no unsafe casts).
            const { data, error } =
                role === "seller"
                    ? await authClient.signUp.email({
                          ...base,
                          wantToSell: true,
                          businessName: businessName.trim(),
                          businessDescription: businessDescription.trim(),
                      })
                    : await authClient.signUp.email(base);

            if (error) {
                console.error("[register] auth error:", error);
                toast.error(
                    error.message ||
                        error.code ||
                        "Registration failed.",
                );
                return;
            }

            // Refresh session so we pick up the role/sellerStatus that the
            // server-side hooks.after just wrote. The signUp response
            // itself doesn't include those fields yet.
            const freshSession = await authClient.getSession();
            const freshUser = freshSession?.data?.user as
                | { role?: string; sellerStatus?: string }
                | undefined;

            toast.success(
                role === "seller"
                    ? "Account created. Your seller application is under review."
                    : "Account created. Welcome to Phirivo!",
            );

            router.replace(
                roleRedirectPath({
                    role: freshUser?.role ?? data?.user?.role ?? role,
                    sellerStatus:
                        freshUser?.sellerStatus ??
                        (role === "seller" ? "pending" : ""),
                }),
            );
        } catch (err) {
            console.error("[register] caught:", err);
            toast.error(
                err instanceof Error
                    ? err.message
                    : "Registration failed. Please try again.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
            <div className="w-full max-w-lg space-y-6">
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
                            Create your account
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Join Phirivo — give good things a second life.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                        {/* Role selector */}
                        <div className="space-y-2">
                            <span className="block text-sm font-medium">
                                I want to
                            </span>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRole("user")}
                                    aria-pressed={role === "user"}
                                    disabled={isSubmitting}
                                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-4 text-center transition-colors disabled:opacity-60 ${
                                        role === "user"
                                            ? "border-primary bg-primary/5"
                                            : "border-border hover:border-primary/40"
                                    }`}
                                >
                                    <ShoppingBag
                                        className={`size-5 ${
                                            role === "user"
                                                ? "text-primary"
                                                : "text-muted-foreground"
                                        }`}
                                    />
                                    <span className="text-sm font-semibold">
                                        Buy
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        Browse &amp; purchase
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setRole("seller")}
                                    aria-pressed={role === "seller"}
                                    disabled={isSubmitting}
                                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-4 text-center transition-colors disabled:opacity-60 ${
                                        role === "seller"
                                            ? "border-accent bg-accent/5"
                                            : "border-border hover:border-accent/40"
                                    }`}
                                >
                                    <Briefcase
                                        className={`size-5 ${
                                            role === "seller"
                                                ? "text-accent"
                                                : "text-muted-foreground"
                                        }`}
                                    />
                                    <span className="text-sm font-semibold">
                                        Sell
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        List &amp; sell items
                                    </span>
                                </button>
                            </div>

                            {role === "seller" && (
                                <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-[#8B3419]">
                                    Your seller account will be reviewed by an
                                    admin before you can create listings. You
                                    can browse and buy immediately.
                                </p>
                            )}
                        </div>

                        {/* Name */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="name"
                                className="block text-sm font-medium"
                            >
                                Full name
                            </label>
                            <Input
                                id="name"
                                type="text"
                                autoComplete="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={isSubmitting}
                                required
                            />
                        </div>

                        {/* Email */}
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
                                disabled={isSubmitting}
                                required
                            />
                        </div>

                        {/* Password */}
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
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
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
                            <p className="text-xs text-muted-foreground">
                                Minimum 6 characters, one uppercase and one
                                lowercase letter.
                            </p>
                        </div>

                        {/* Confirm password */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="confirmPassword"
                                className="block text-sm font-medium"
                            >
                                Confirm password
                            </label>
                            <Input
                                id="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                disabled={isSubmitting}
                                required
                            />
                        </div>

                        {/* Seller-specific fields */}
                        {role === "seller" && (
                            <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
                                <p className="text-sm font-semibold">
                                    Seller details
                                </p>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="businessName"
                                        className="block text-sm font-medium"
                                    >
                                        Business name
                                    </label>
                                    <Input
                                        id="businessName"
                                        type="text"
                                        value={businessName}
                                        onChange={(e) =>
                                            setBusinessName(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        required={role === "seller"}
                                        placeholder="e.g. Rahman Electronics"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="businessDescription"
                                        className="block text-sm font-medium"
                                    >
                                        About your business
                                    </label>
                                    <Textarea
                                        id="businessDescription"
                                        value={businessDescription}
                                        onChange={(e) =>
                                            setBusinessDescription(
                                                e.target.value,
                                            )
                                        }
                                        disabled={isSubmitting}
                                        required={role === "seller"}
                                        placeholder="Tell buyers what you sell and where you operate."
                                        rows={3}
                                    />
                                </div>
                            </div>
                        )}

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-11 w-full"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Creating account...
                                </>
                            ) : role === "seller" ? (
                                "Create seller account"
                            ) : (
                                "Create account"
                            )}
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link
                            href="/login"
                            className="font-medium text-primary hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </main>
    );
}
