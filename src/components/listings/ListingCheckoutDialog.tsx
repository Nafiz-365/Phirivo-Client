"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useMutation } from "@tanstack/react-query";
import {
    ArrowRight,
    Loader2,
    LockKeyhole,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Listing } from "@/lib/listings";
import { formatBdt } from "@/lib/profile";
import { bffPost } from "@/lib/server-api";

export interface CheckoutFields {
    name: string;
    phone: string;
    address: string;
}

type CheckoutField = keyof CheckoutFields;
type CheckoutErrors = Partial<Record<CheckoutField, string>>;

interface ListingCheckoutDialogProps {
    listing: Listing;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    fields: CheckoutFields;
    onFieldChange: (field: CheckoutField, value: string) => void;
}

function validateCheckout(values: {
    name: string;
    phone: string;
    address: string;
}): CheckoutErrors {
    const errors: CheckoutErrors = {};
    const name = values.name.trim();
    const phone = values.phone.trim();
    const address = values.address.trim();

    if (name.length < 2) {
        errors.name = "Enter your full name (at least 2 characters).";
    } else if (name.length > 120) {
        errors.name = "Name must be 120 characters or fewer.";
    }

    if (phone.length < 6) {
        errors.phone = "Enter a valid phone number.";
    } else if (phone.length > 30) {
        errors.phone = "Phone number must be 30 characters or fewer.";
    }

    if (address.length < 10) {
        errors.address =
            "Enter your full shipping address (at least 10 characters).";
    } else if (address.length > 500) {
        errors.address = "Address must be 500 characters or fewer.";
    }

    return errors;
}

export function ListingCheckoutDialog({
    listing,
    open,
    onOpenChange,
    fields,
    onFieldChange,
}: ListingCheckoutDialogProps) {
    const [errors, setErrors] = useState<CheckoutErrors>({});
    const nameRef = useRef<HTMLInputElement | null>(null);
    const phoneRef = useRef<HTMLInputElement | null>(null);
    const addressRef = useRef<HTMLTextAreaElement | null>(null);

    const checkoutMutation = useMutation({
        mutationFn: async (values: {
            name: string;
            phone: string;
            address: string;
        }) => {
            const orderResult = await bffPost<{ order: { _id: string } }>(
                "/orders",
                {
                    listingId: listing._id,
                    shippingAddress: values,
                },
            );
            const paymentResult = await bffPost<{ url: string }>(
                "/payments/initiate",
                { orderId: orderResult.order._id },
            );
            return paymentResult;
        },
        onSuccess: (payment) => {
            window.location.href = payment.url;
        },
        onError: (error: Error) => {
            toast.error(error.message || "Could not start checkout.");
        },
    });

    function clearFieldError(field: CheckoutField) {
        setErrors((current) =>
            current[field] ? { ...current, [field]: undefined } : current,
        );
    }

    function handleOpenChange(nextOpen: boolean) {
        if (!nextOpen) {
            setErrors({});
        }
        onOpenChange(nextOpen);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (checkoutMutation.isPending) return;

        const nextErrors = validateCheckout(fields);
        setErrors(nextErrors);

        if (nextErrors.name) {
            nameRef.current?.focus();
            return;
        }
        if (nextErrors.phone) {
            phoneRef.current?.focus();
            return;
        }
        if (nextErrors.address) {
            addressRef.current?.focus();
            return;
        }

        checkoutMutation.mutate({
            name: fields.name.trim(),
            phone: fields.phone.trim(),
            address: fields.address.trim(),
        });
    }

    return (
        <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Backdrop className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-sm transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
                <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-[90] max-h-[min(92dvh,48rem)] w-[min(94vw,34rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl outline-none transition-all duration-200 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                Checkout
                            </p>
                            <DialogPrimitive.Title className="mt-1 font-display text-2xl font-bold">
                                Shipping details
                            </DialogPrimitive.Title>
                            <DialogPrimitive.Description className="mt-1 text-sm leading-6 text-muted-foreground">
                                Confirm where we should deliver this item
                                before continuing to secure payment.
                            </DialogPrimitive.Description>
                        </div>
                        <DialogPrimitive.Close
                            render={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Close checkout dialog"
                                    className="-mr-1 -mt-1 size-11 shrink-0 rounded-full"
                                >
                                    <X
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </Button>
                            }
                        />
                    </div>

                    <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
                        <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={listing.images?.[0] || "/file.svg"}
                                alt=""
                                className="size-full object-cover"
                            />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-semibold leading-snug">
                                {listing.title}
                            </p>
                            <p className="mt-1 font-display text-base font-bold text-primary tabular-nums">
                                {formatBdt(listing.price)}
                            </p>
                        </div>
                    </div>

                    <form
                        className="mt-5 space-y-4"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div>
                            <label
                                htmlFor="checkout-name"
                                className="mb-1.5 block text-sm font-semibold text-foreground"
                            >
                                Full name
                            </label>
                            <Input
                                ref={nameRef}
                                id="checkout-name"
                                name="name"
                                autoComplete="name"
                                required
                                maxLength={120}
                                value={fields.name}
                                onChange={(event) => {
                                    onFieldChange("name", event.target.value);
                                    clearFieldError("name");
                                }}
                                placeholder="e.g. Ayesha Rahman"
                                aria-invalid={Boolean(errors.name)}
                                aria-describedby={
                                    errors.name
                                        ? "checkout-name-error"
                                        : undefined
                                }
                                className="h-11 rounded-xl"
                            />
                            {errors.name && (
                                <p
                                    id="checkout-name-error"
                                    className="mt-1.5 text-xs font-medium text-destructive"
                                >
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="checkout-phone"
                                className="mb-1.5 block text-sm font-semibold text-foreground"
                            >
                                Phone number
                            </label>
                            <Input
                                ref={phoneRef}
                                id="checkout-phone"
                                name="phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                required
                                maxLength={30}
                                value={fields.phone}
                                onChange={(event) => {
                                    onFieldChange("phone", event.target.value);
                                    clearFieldError("phone");
                                }}
                                placeholder="01XXXXXXXXX"
                                aria-invalid={Boolean(errors.phone)}
                                aria-describedby={
                                    errors.phone
                                        ? "checkout-phone-error"
                                        : undefined
                                }
                                className="h-11 rounded-xl"
                            />
                            {errors.phone && (
                                <p
                                    id="checkout-phone-error"
                                    className="mt-1.5 text-xs font-medium text-destructive"
                                >
                                    {errors.phone}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="checkout-address"
                                className="mb-1.5 block text-sm font-semibold text-foreground"
                            >
                                Shipping address
                            </label>
                            <Textarea
                                ref={addressRef}
                                id="checkout-address"
                                name="address"
                                autoComplete="street-address"
                                required
                                maxLength={500}
                                rows={3}
                                value={fields.address}
                                onChange={(event) => {
                                    onFieldChange(
                                        "address",
                                        event.target.value,
                                    );
                                    clearFieldError("address");
                                }}
                                placeholder="House, road, area, city"
                                aria-invalid={Boolean(errors.address)}
                                aria-describedby={
                                    errors.address
                                        ? "checkout-address-error"
                                        : undefined
                                }
                                className="min-h-24 resize-y rounded-xl"
                            />
                            {errors.address && (
                                <p
                                    id="checkout-address-error"
                                    className="mt-1.5 text-xs font-medium text-destructive"
                                >
                                    {errors.address}
                                </p>
                            )}
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            variant="accent"
                            disabled={checkoutMutation.isPending}
                            className="h-12 w-full rounded-xl text-base font-bold shadow-sm shadow-accent/25"
                        >
                            {checkoutMutation.isPending ? (
                                <>
                                    <Loader2
                                        aria-hidden="true"
                                        className="size-4 animate-spin motion-reduce:animate-none"
                                    />
                                    Preparing checkout...
                                </>
                            ) : (
                                <>
                                    <LockKeyhole
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                    Continue to Stripe
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </>
                            )}
                        </Button>

                        <p className="text-center text-xs leading-5 text-muted-foreground">
                            You will be redirected to Stripe&apos;s secure
                            payment page.
                        </p>
                    </form>
                </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
