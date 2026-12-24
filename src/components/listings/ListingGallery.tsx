"use client";

import { useState, type KeyboardEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
    ChevronLeft,
    ChevronRight,
    Expand,
    Sparkles,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ListingGalleryProps {
    title: string;
    images: string[];
    isFeatured: boolean;
}

export function ListingGallery({
    title,
    images,
    isFeatured,
}: ListingGalleryProps) {
    const galleryImages = images.length > 0 ? images : ["/file.svg"];
    const [activeIndex, setActiveIndex] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const count = galleryImages.length;
    const safeIndex = activeIndex < count ? activeIndex : 0;
    const activeImage = galleryImages[safeIndex];

    function showPrevious() {
        setActiveIndex((current) => (current - 1 + count) % count);
    }

    function showNext() {
        setActiveIndex((current) => (current + 1) % count);
    }

    function handleLightboxKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (count <= 1) return;
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            showPrevious();
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            showNext();
        }
    }

    return (
        <>
            <section
                aria-label="Listing images"
                className="min-w-0 lg:col-start-1 lg:row-start-1"
            >
                <div className="rounded-2xl border border-border bg-card p-2 shadow-xs sm:p-3">
                    <div className="group relative overflow-hidden rounded-xl bg-muted">
                        <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            aria-label={`Open image ${safeIndex + 1} of ${count} for ${title} in fullscreen`}
                            className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={activeImage}
                                alt=""
                                className="aspect-4/3 w-full object-cover sm:aspect-16/11"
                            />
                        </button>

                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/20 to-transparent"
                        />

                        {isFeatured && (
                            <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/95 px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-sm ring-1 ring-border/70 backdrop-blur-sm sm:left-4 sm:top-4">
                                <Sparkles
                                    aria-hidden="true"
                                    className="size-3.5 fill-accent text-accent"
                                />
                                Featured
                            </span>
                        )}

                        <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            aria-label="Open fullscreen gallery"
                            className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-full border border-white/20 bg-background/90 text-foreground shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none motion-reduce:hover:scale-100 sm:right-4 sm:top-4"
                        >
                            <Expand aria-hidden="true" className="size-4.5" />
                        </button>

                        <span
                            aria-live="polite"
                            aria-atomic="true"
                            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-foreground/75 px-2.5 py-1 text-xs font-semibold tabular-nums text-background backdrop-blur-sm sm:bottom-4 sm:right-4"
                        >
                            {safeIndex + 1} / {count}
                        </span>

                        {count > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={showPrevious}
                                    aria-label="Previous image"
                                    className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-background/90 text-foreground shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none motion-reduce:hover:scale-100 sm:left-4"
                                >
                                    <ChevronLeft
                                        aria-hidden="true"
                                        className="size-5"
                                    />
                                </button>
                                <button
                                    type="button"
                                    onClick={showNext}
                                    aria-label="Next image"
                                    className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-background/90 text-foreground shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none motion-reduce:hover:scale-100 sm:right-4"
                                >
                                    <ChevronRight
                                        aria-hidden="true"
                                        className="size-5"
                                    />
                                </button>
                            </>
                        )}
                    </div>

                    {count > 1 && (
                        <div
                            aria-label="Listing image thumbnails"
                            className="hide-scrollbar mt-2.5 flex gap-2 overflow-x-auto px-0.5 pb-0.5 sm:mt-3 sm:gap-2.5"
                        >
                            {galleryImages.map((image, index) => {
                                const isActive = index === safeIndex;
                                return (
                                    <button
                                        key={`${image}-${index}`}
                                        type="button"
                                        onClick={() => setActiveIndex(index)}
                                        aria-label={`Show image ${index + 1} of ${count}`}
                                        aria-pressed={isActive}
                                        className={cn(
                                            "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none sm:size-20",
                                            isActive
                                                ? "border-primary shadow-sm"
                                                : "border-transparent opacity-70 hover:opacity-100",
                                        )}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={image}
                                            alt=""
                                            loading="lazy"
                                            className="size-full object-cover"
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            <DialogPrimitive.Root
                open={isLightboxOpen}
                onOpenChange={setIsLightboxOpen}
            >
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Backdrop className="fixed inset-0 z-90 bg-black/95 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
                    <DialogPrimitive.Popup
                        className="fixed inset-0 z-100 flex flex-col bg-transparent text-white outline-none transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
                        onKeyDown={handleLightboxKeyDown}
                    >
                        <DialogPrimitive.Title className="sr-only">
                            {title} image gallery
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="sr-only">
                            Image {safeIndex + 1} of {count}. Use the left and
                            right arrow keys to browse images, or press Escape
                            to close.
                        </DialogPrimitive.Description>

                        <div className="flex items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
                            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium tabular-nums text-white/90">
                                {safeIndex + 1} / {count}
                            </span>
                            <DialogPrimitive.Close
                                render={
                                    <button
                                        type="button"
                                        aria-label="Close image gallery"
                                        className="grid size-11 cursor-pointer place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </button>
                                }
                            />
                        </div>

                        <div
                            onClick={(event) => {
                                if (event.target === event.currentTarget) {
                                    setIsLightboxOpen(false);
                                }
                            }}
                            className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-3 sm:px-16"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={activeImage}
                                alt={`${title} - image ${safeIndex + 1} of ${count}`}
                                className="max-h-[68dvh] max-w-full rounded-xl object-contain shadow-2xl sm:max-h-[74dvh]"
                            />

                            {count > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={showPrevious}
                                        aria-label="Previous image"
                                        className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:left-6"
                                    >
                                        <ChevronLeft
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={showNext}
                                        aria-label="Next image"
                                        className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-6"
                                    >
                                        <ChevronRight
                                            aria-hidden="true"
                                            className="size-5"
                                        />
                                    </button>
                                </>
                            )}
                        </div>

                        {count > 1 && (
                            <div className="hide-scrollbar flex justify-center gap-2 overflow-x-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-1 sm:px-6">
                                {galleryImages.map((image, index) => {
                                    const isActive = index === safeIndex;
                                    return (
                                        <button
                                            key={`${image}-lightbox-${index}`}
                                            type="button"
                                            onClick={() =>
                                                setActiveIndex(index)
                                            }
                                            aria-label={`Show image ${index + 1} of ${count}`}
                                            aria-pressed={isActive}
                                            className={cn(
                                                "relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:size-16",
                                                isActive
                                                    ? "border-white opacity-100"
                                                    : "border-transparent opacity-55 hover:opacity-90",
                                            )}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={image}
                                                alt=""
                                                className="size-full object-cover"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        {count === 1 && (
                            <div className="pb-[max(1.25rem,env(safe-area-inset-bottom))]" />
                        )}
                    </DialogPrimitive.Popup>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </>
    );
}
