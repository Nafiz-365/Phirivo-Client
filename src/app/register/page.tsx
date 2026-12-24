"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    BadgeCheck,
    Briefcase,
    Camera,
    Check,
    Eye,
    EyeOff,
    Loader2,
    ShieldCheck,
    ShoppingBag,
    Store,
    X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { roleRedirectPath } from "@/lib/auth-utils";
import { bffPatch } from "@/lib/server-api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhirivoMark } from "@/components/common/PhirivoMark";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [showUrlInput, setShowUrlInput] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [businessName, setBusinessName] = useState("");
    const [businessDescription, setBusinessDescription] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        return () => {
            if (photoPreview) URL.revokeObjectURL(photoPreview);
        };
    }, [photoPreview]);

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
        if (!allowed.has(file.type)) {
            toast.error("Please choose a JPEG, PNG, or WebP image.");
            return;
        }
        if (file.size === 0 || file.size > 5 * 1024 * 1024) {
            toast.error("Image must be smaller than 5 MB.");
            return;
        }
        if (photoPreview) URL.revokeObjectURL(photoPreview);
        setPhotoFile(file);
        setPhotoPreview(URL.createObjectURL(file));
        setProfileImage("");
        setShowUrlInput(false);
    };

    const clearPhoto = () => {
        if (photoPreview) URL.revokeObjectURL(photoPreview);
        setPhotoFile(null);
        setPhotoPreview(null);
        setProfileImage("");
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const passwordChecks = [
        { label: "6+ chars", met: password.length >= 6 },
        { label: "Uppercase", met: /[A-Z]/.test(password) },
        { label: "Lowercase", met: /[a-z]/.test(password) },
    ];
    const passwordsMatch =
        confirmPassword.length > 0 && password === confirmPassword;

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
                    error.message || error.code || "Registration failed.",
                );
                return;
            }

            // Upload device photo now that the user has an authenticated session
            if (photoFile) {
                try {
                    const formData = new FormData();
                    formData.set("image", photoFile);
                    formData.set("purpose", "profile");
                    const uploadRes = await fetch("/api/upload/image", {
                        method: "POST",
                        body: formData,
                    });
                    if (!uploadRes.ok) {
                        const uploadErr = (await uploadRes
                            .json()
                            .catch(() => ({}))) as { error?: string };
                        throw new Error(
                            uploadErr.error || "Photo upload failed.",
                        );
                    }
                    const { url } = (await uploadRes.json()) as { url: string };
                    await bffPatch("/users/me", { image: url });
                } catch (uploadError) {
                    console.error("[register] photo upload:", uploadError);
                    toast.error(
                        "Account created, but profile photo could not be uploaded. You can add it from Profile.",
                    );
                }
            }

            const freshSession = await authClient.getSession();
            const freshUser = freshSession?.data?.user as
                | { role?: string; sellerStatus?: string }
                | undefined;

            toast.success(
                role === "seller"
                    ? "Account created! Your seller application is under review."
                    : "Welcome to Phirivo!",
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
        <MotionConfig reducedMotion="user">
            <main className="grid min-h-svh overflow-x-clip bg-background lg:grid-cols-[0.8fr_1.2fr]">
                {/* Left branded panel (desktop) */}
                <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-8 text-primary-foreground lg:flex xl:p-10">
                    <Image
                        src="/images/hero/camera-gear.png"
                        alt=""
                        fill
                        sizes="40vw"
                        className="object-cover opacity-20"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-linear-to-br from-primary/95 via-primary/90 to-primary/80"
                    />

                    <div className="relative z-10 flex items-center justify-between">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5"
                        >
                            <PhirivoMark
                                className="size-9"
                                tone="on-brand"
                                animated
                            />
                            <span className="font-display text-xl font-bold tracking-tight">
                                Phirivo
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-xs font-medium text-primary-foreground/90 transition-colors hover:bg-primary-foreground/20"
                        >
                            <ArrowLeft
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Home
                        </Link>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: EASE_OUT }}
                        className="relative z-10 space-y-5"
                    >
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                                Join Phirivo
                            </p>
                            <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
                                One account to buy and sell safely.
                            </h1>
                            <p className="mt-3 text-sm leading-6 text-primary-foreground/80">
                                Browse verified pre-owned finds right away, or
                                apply to sell your unused items in BDT.
                            </p>
                        </div>

                        <ul className="space-y-2.5 border-t border-primary-foreground/15 pt-5 text-sm text-primary-foreground/90">
                            <li className="flex items-center gap-2.5">
                                <BadgeCheck
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-accent"
                                />
                                Instant buyer access with Stripe BDT checkout
                            </li>
                            <li className="flex items-center gap-2.5">
                                <ShieldCheck
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-accent"
                                />
                                Manual review keeps sellers trustworthy
                            </li>
                            <li className="flex items-center gap-2.5">
                                <Store
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-accent"
                                />
                                Upgrade from buyer to seller anytime
                            </li>
                        </ul>
                    </motion.div>

                    <p className="relative z-10 text-xs text-primary-foreground/60">
                        © {new Date().getFullYear()} Phirivo
                    </p>
                </aside>

                {/* Right compact form panel */}
                <section className="flex flex-col justify-center px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
                    {/* Mobile top bar */}
                    <div className="mb-4 flex items-center justify-between lg:hidden">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2"
                        >
                            <PhirivoMark className="size-8" animated />
                            <span className="font-display text-lg font-bold text-primary">
                                Phirivo
                            </span>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft
                                aria-hidden="true"
                                className="size-3.5"
                            />
                            Back
                        </Link>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: EASE_OUT }}
                        className="mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
                    >
                        <div className="flex items-baseline justify-between gap-3">
                            <div>
                                <h2 className="font-display text-2xl font-bold tracking-tight">
                                    Create account
                                </h2>
                                <p className="mt-0.5 text-sm text-muted-foreground">
                                    Quick signup — takes under a minute.
                                </p>
                            </div>
                        </div>

                        {/* Compact segmented role toggle */}
                        <div
                            className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/60 p-1"
                            role="radiogroup"
                            aria-label="Account type"
                        >
                            <button
                                type="button"
                                role="radio"
                                aria-checked={role === "user"}
                                onClick={() => setRole("user")}
                                disabled={isSubmitting}
                                className={cn(
                                    "flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-60",
                                    role === "user"
                                        ? "bg-card text-primary shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <ShoppingBag
                                    aria-hidden="true"
                                    className="size-4"
                                />
                                Buy
                            </button>

                            <button
                                type="button"
                                role="radio"
                                aria-checked={role === "seller"}
                                onClick={() => setRole("seller")}
                                disabled={isSubmitting}
                                className={cn(
                                    "flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-60",
                                    role === "seller"
                                        ? "bg-card text-accent-foreground shadow-xs ring-1 ring-accent/40"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Briefcase
                                    aria-hidden="true"
                                    className="size-4"
                                />
                                Sell
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="mt-4 space-y-3"
                        >
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="name"
                                        className="block text-xs font-medium text-foreground"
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
                                        placeholder="e.g. Rahim Uddin"
                                        disabled={isSubmitting}
                                        required
                                        className="h-10 rounded-xl"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label
                                        htmlFor="email"
                                        className="block text-xs font-medium text-foreground"
                                    >
                                        Email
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
                                        className="h-10 rounded-xl"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="password"
                                        className="block text-xs font-medium text-foreground"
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
                                            placeholder="Create password"
                                            disabled={isSubmitting}
                                            required
                                            className="h-10 rounded-xl pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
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

                                <div className="space-y-1">
                                    <label
                                        htmlFor="confirmPassword"
                                        className="block text-xs font-medium text-foreground"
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
                                        placeholder="Repeat password"
                                        disabled={isSubmitting}
                                        required
                                        className="h-10 rounded-xl"
                                    />
                                </div>
                            </div>

                            {/* Compact live password rules */}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                {passwordChecks.map((check) => (
                                    <span
                                        key={check.label}
                                        className={cn(
                                            "inline-flex items-center gap-1 text-[11px] transition-colors",
                                            check.met
                                                ? "font-medium text-primary"
                                                : "text-muted-foreground",
                                        )}
                                    >
                                        <Check
                                            aria-hidden="true"
                                            className={cn(
                                                "size-3",
                                                check.met
                                                    ? "opacity-100"
                                                    : "opacity-35",
                                            )}
                                        />
                                        {check.label}
                                    </span>
                                ))}
                                {confirmPassword.length > 0 && (
                                    <span
                                        className={cn(
                                            "inline-flex items-center gap-1 text-[11px] font-medium",
                                            passwordsMatch
                                                ? "text-primary"
                                                : "text-destructive",
                                        )}
                                    >
                                        <Check
                                            aria-hidden="true"
                                            className="size-3"
                                        />
                                        {passwordsMatch
                                            ? "Matched"
                                            : "Mismatch"}
                                    </span>
                                )}
                            </div>

                            {/* Optional seller fields */}
                            <AnimatePresence initial={false}>
                                {role === "seller" && (
                                    <motion.div
                                        key="seller-fields"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{
                                            duration: 0.25,
                                            ease: EASE_OUT,
                                        }}
                                        className="overflow-hidden"
                                    >
                                        <div className="space-y-2.5 rounded-xl border border-accent/30 bg-accent/5 p-3">
                                            <p className="text-xs font-semibold text-foreground">
                                                Seller details{" "}
                                                <span className="font-normal text-muted-foreground">
                                                    (admin reviewed before
                                                    listing)
                                                </span>
                                            </p>
                                            <Input
                                                id="businessName"
                                                type="text"
                                                aria-label="Business name"
                                                value={businessName}
                                                onChange={(e) =>
                                                    setBusinessName(
                                                        e.target.value,
                                                    )
                                                }
                                                disabled={isSubmitting}
                                                required
                                                placeholder="Shop or business name"
                                                className="h-9 rounded-lg bg-background"
                                            />
                                            <Textarea
                                                id="businessDescription"
                                                aria-label="About your business"
                                                value={businessDescription}
                                                onChange={(e) =>
                                                    setBusinessDescription(
                                                        e.target.value,
                                                    )
                                                }
                                                disabled={isSubmitting}
                                                required
                                                placeholder="What do you sell and where are you located?"
                                                rows={2}
                                                className="min-h-16 rounded-lg bg-background"
                                            />
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Compact device photo upload + optional URL */}
                            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/35 p-2.5">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handlePhotoChange}
                                    disabled={isSubmitting}
                                    className="hidden"
                                    aria-label="Upload profile photo"
                                />

                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="relative grid size-11 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-primary/40 bg-card text-primary transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-60"
                                    aria-label="Choose profile photo from device"
                                >
                                    {photoPreview || profileImage.trim() ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={
                                                photoPreview ||
                                                profileImage.trim()
                                            }
                                            alt="Profile preview"
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <Camera
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    )}
                                </button>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                            className="cursor-pointer text-xs font-semibold text-foreground hover:text-primary"
                                        >
                                            {photoFile
                                                ? photoFile.name
                                                : "Upload photo (optional)"}
                                        </button>
                                        {(photoFile || profileImage.trim()) && (
                                            <button
                                                type="button"
                                                onClick={clearPhoto}
                                                disabled={isSubmitting}
                                                className="inline-flex cursor-pointer items-center gap-0.5 text-[11px] font-medium text-destructive hover:underline"
                                                aria-label="Remove profile photo"
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    className="size-3"
                                                />
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        JPG, PNG, WebP up to 5 MB ·{" "}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowUrlInput((v) => !v)
                                            }
                                            className="cursor-pointer font-medium text-primary underline-offset-2 hover:underline"
                                        >
                                            {showUrlInput
                                                ? "Hide URL"
                                                : "Use URL instead"}
                                        </button>
                                    </p>
                                </div>
                            </div>

                            {showUrlInput && (
                                <Input
                                    id="profileImage"
                                    type="url"
                                    aria-label="Profile photo URL"
                                    value={profileImage}
                                    onChange={(e) => {
                                        if (photoFile) clearPhoto();
                                        setProfileImage(e.target.value);
                                    }}
                                    disabled={isSubmitting}
                                    placeholder="https://example.com/photo.jpg"
                                    className="h-9 rounded-xl"
                                />
                            )}

                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-10 w-full rounded-xl font-semibold"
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

                        <p className="mt-4 text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="font-semibold text-primary underline-offset-4 hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </motion.div>

                    <p className="mt-3 text-center text-[11px] text-muted-foreground">
                        By signing up, you agree to our{" "}
                        <Link
                            href="/terms"
                            className="underline underline-offset-2 hover:text-foreground"
                        >
                            Terms
                        </Link>{" "}
                        &amp;{" "}
                        <Link
                            href="/privacy"
                            className="underline underline-offset-2 hover:text-foreground"
                        >
                            Privacy Policy
                        </Link>
                        .
                    </p>
                </section>
            </main>
        </MotionConfig>
    );
}
