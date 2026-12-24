"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

const HERO_SLIDES = [
    {
        src: "/images/phirivo-clothing-racks.jpg",
        alt: "Pre-owned clothing displayed on wooden racks inside a curated shop",
        label: "Pre-owned Fashion",
    },
    {
        src: "/images/hero/camera-gear.png",
        alt: "Sony camera, lens, binoculars, and travel journal arranged on wood",
        label: "Cameras & Tech",
    },
    {
        src: "/images/hero/vintage-vinyl.png",
        alt: "Vintage suitcase turntable with vinyl records and a potted plant",
        label: "Vinyl & Audio",
    },
    {
        src: "/images/hero/vintage-journal.png",
        alt: "Vintage handwritten journal with dried flowers and a keepsake photo",
        label: "Books & Vintage",
    },
] as const;

const SLIDE_INTERVAL_MS = 5000;

export function HeroSlideshow({ children }: { children: ReactNode }) {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setActiveIndex((current) => (current + 1) % HERO_SLIDES.length);
        }, SLIDE_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, []);

    const activeSlide = HERO_SLIDES[activeIndex];

    return (
        <section className="relative isolate flex min-h-120 w-full items-center overflow-hidden bg-primary text-primary-foreground sm:min-h-136 lg:min-h-156">
            {/* Continuously changing background images */}
            <div aria-hidden="true" className="absolute inset-0 -z-20">
                {HERO_SLIDES.map((slide, index) => {
                    const isActive = index === activeIndex;
                    return (
                        <div
                            key={slide.src}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                isActive ? "opacity-100" : "opacity-0"
                            }`}
                        >
                            <Image
                                src={slide.src}
                                alt={slide.alt}
                                fill
                                preload={index === 0}
                                sizes="100vw"
                                className={`object-cover transition-transform duration-6000 ease-out motion-reduce:transition-none ${
                                    isActive ? "scale-105" : "scale-100"
                                }`}
                            />
                        </div>
                    );
                })}
            </div>

            {/* Layered forest-green scrim for effortless readability */}
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-r from-primary/95 via-primary/80 to-primary/45"
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-t from-primary/85 via-primary/20 to-primary/40"
            />

            <div className="relative mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
                {children}

                {/* Compact slide caption & interactive dots */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-primary-foreground/15 pt-4 sm:mt-10">
                    <div className="flex items-center gap-2 text-xs font-medium text-primary-foreground/90 sm:text-sm">
                        <span
                            aria-hidden="true"
                            className="size-2 rounded-full bg-accent"
                        />
                        <AnimatePresence mode="wait">
                            <motion.span
                                key={activeSlide.label}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.25 }}
                            >
                                Now showing: {activeSlide.label}
                            </motion.span>
                        </AnimatePresence>
                    </div>

                    <div
                        className="flex items-center gap-2"
                        role="tablist"
                        aria-label="Hero background slides"
                    >
                        {HERO_SLIDES.map((slide, index) => {
                            const isActive = index === activeIndex;
                            return (
                                <button
                                    key={slide.src}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-label={`Show slide ${index + 1}: ${slide.label}`}
                                    onClick={() => setActiveIndex(index)}
                                    className={`relative h-2 cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                                        isActive
                                            ? "w-10 bg-primary-foreground/30"
                                            : "w-2 bg-primary-foreground/45 hover:bg-primary-foreground/75"
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            key={activeIndex}
                                            initial={{ scaleX: 0 }}
                                            animate={{ scaleX: 1 }}
                                            transition={{
                                                duration:
                                                    SLIDE_INTERVAL_MS / 1000,
                                                ease: "linear",
                                            }}
                                            className="absolute inset-0 origin-left rounded-full bg-accent"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
