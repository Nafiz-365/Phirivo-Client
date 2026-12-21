"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShoppingBag, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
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
    const [profileImage, setProfileImage] = useState("");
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
                image: profileImage.trim() || undefined,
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
                    : "Account created",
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
        <main className="flex min-h-screen items-center bg-background px-4 py-8 sm:px-6 lg:py-12">
            <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
                <section className="space-y-6">
                    <Link href="/" className="inline-flex items-center gap-3">
                        <PhirivoMark className="size-12" />
                        <span className="font-display text-2xl font-medium text-primary">
                            Phirivo
                        </span>
                    </Link>
                    <div>
                        <p className="text-sm font-medium text-primary">
                            Join the marketplace
                        </p>
                        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                            Create your account
                        </h1>
                        <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                            Buy pre-owned goods or apply to sell. One account
                            supports both paths.
                        </p>
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">I want to</p>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setRole("user")}
                                aria-pressed={role === "user"}
                                disabled={isSubmitting}
                                className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border p-3 text-center transition-colors disabled:opacity-60 ${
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
                                <span className="text-sm font-semibold">Buy</span>
                                <span className="text-xs text-muted-foreground">
                                    Browse &amp; purchase
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole("seller")}
                                aria-pressed={role === "seller"}
                                disabled={isSubmitting}
                                className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border p-3 text-center transition-colors disabled:opacity-60 ${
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
                                <span className="text-sm font-semibold">Sell</span>
                                <span className="text-xs text-muted-foreground">
                                    List &amp; sell items
                                </span>
                            </button>
                        </div>
                        {role === "seller" && (
                            <p className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 text-xs text-accent-foreground">
                                Seller accounts require admin review before
                                listing products.
                            </p>
                        )}
                    </div>
                </section>

                <Card className="rounded-xl">
                    <CardHeader>
                        <CardTitle className="font-display text-xl">
                            Account details
                        </CardTitle>
                        <CardDescription>
                            Use a valid email and a secure password.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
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
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        required
                                    />
                                </div>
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
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profileImage"
                                        className="block text-sm font-medium"
                                    >
                                        Profile image URL{" "}
                                        <span className="text-muted-foreground">
                                            (optional)
                                        </span>
                                    </label>
                                    <Input
                                        id="profileImage"
                                        type="url"
                                        value={profileImage}
                                        onChange={(e) =>
                                            setProfileImage(e.target.value)
                                        }
                                        disabled={isSubmitting}
                                        placeholder="https://example.com/profile.jpg"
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
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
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
                                </div>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Minimum 6 characters, one uppercase and one
                                lowercase letter.
                            </p>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="confirmPassword"
                                    className="block text-sm font-medium"
                                >
                                    Confirm password
                                </label>
                                <Input
                                    id="confirmPassword"
                                    type={
                                        showPassword ? "text" : "password"
                                    }
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    disabled={isSubmitting}
                                    required
                                />
                            </div>

                            {role === "seller" && (
                                <div className="grid gap-4 rounded-xl border border-border bg-muted/40 p-4 sm:grid-cols-2">
                                    <p className="text-sm font-semibold sm:col-span-2">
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
                                            required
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
                                            required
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
                    </CardContent>
                    <CardFooter className="justify-center">
                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="font-medium text-primary hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </main>
    );
}
