"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useState } from "react";
import { PhirivoMark } from "./PhirivoMark";

const LOADER_DURATION_MS = 1600;
const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PhirivoLoader() {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const timer = window.setTimeout(
            () => setIsVisible(false),
            LOADER_DURATION_MS,
        );
        return () => window.clearTimeout(timer);
    }, []);

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {isVisible && (
                    <motion.div
                        key="phirivo-loader"
                        role="status"
                        aria-label="Loading Phirivo"
                        initial={{ opacity: 1 }}
                        exit={{
                            opacity: 0,
                            scale: 1.04,
                            transition: { duration: 0.45, ease: EASE_OUT_EXPO },
                        }}
                        className="fixed inset-0 z-9999 flex flex-col items-center justify-center overflow-hidden bg-primary text-primary-foreground"
                    >
                        {/* Subtle ambient glow layers */}
                        <motion.div
                            aria-hidden="true"
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1.15, opacity: 1 }}
                            transition={{ duration: 1.1, ease: EASE_OUT_EXPO }}
                            className="pointer-events-none absolute size-80 rounded-full bg-accent/10 blur-3xl sm:size-96"
                        />

                        {/* Logo assembly with rotating orbital ring */}
                        <div className="relative flex size-32 items-center justify-center sm:size-36">
                            {/* Outer dashed ring representing circulation */}
                            <motion.svg
                                aria-hidden="true"
                                viewBox="0 0 120 120"
                                fill="none"
                                className="absolute inset-0 size-full"
                                initial={{ opacity: 0, rotate: -60 }}
                                animate={{ opacity: 1, rotate: 120 }}
                                transition={{
                                    opacity: { duration: 0.4 },
                                    rotate: { duration: 1.8, ease: "linear" },
                                }}
                            >
                                <circle
                                    cx="60"
                                    cy="60"
                                    r="56"
                                    stroke="var(--primary-foreground)"
                                    strokeOpacity="0.16"
                                    strokeWidth="1.5"
                                    strokeDasharray="6 8"
                                />
                            </motion.svg>

                            {/* Accent progress arc */}
                            <motion.svg
                                aria-hidden="true"
                                viewBox="0 0 120 120"
                                fill="none"
                                className="absolute inset-0 size-full -rotate-90"
                            >
                                <motion.circle
                                    cx="60"
                                    cy="60"
                                    r="50"
                                    stroke="var(--accent)"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    initial={{ pathLength: 0, opacity: 0.3 }}
                                    animate={{ pathLength: 1, opacity: 1 }}
                                    transition={{
                                        duration: LOADER_DURATION_MS / 1000 - 0.1,
                                        ease: EASE_OUT_EXPO,
                                    }}
                                />
                            </motion.svg>

                            {/* Animated brand mark */}
                            <div className="relative grid size-22 place-items-center rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 backdrop-blur-sm sm:size-24">
                                <PhirivoMark
                                    className="size-16 sm:size-18"
                                    tone="on-brand"
                                    animated
                                />
                            </div>
                        </div>

                        {/* Wordmark reveal */}
                        <motion.h1
                            initial={{ opacity: 0, y: 12, letterSpacing: "0.14em" }}
                            animate={{ opacity: 1, y: 0, letterSpacing: "-0.02em" }}
                            transition={{
                                duration: 0.55,
                                delay: 0.35,
                                ease: EASE_OUT_EXPO,
                            }}
                            className="mt-6 font-display text-3xl font-bold text-primary-foreground sm:text-4xl"
                        >
                            Phirivo
                        </motion.h1>

                        {/* Meaningful tagline */}
                        <motion.p
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.45,
                                delay: 0.65,
                                ease: EASE_OUT_EXPO,
                            }}
                            className="mt-2 flex items-center gap-2 text-xs font-medium tracking-wide text-primary-foreground/75 sm:text-sm"
                        >
                            <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-accent"
                            />
                            Give good things a second life
                            <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-accent"
                            />
                        </motion.p>

                        {/* Minimal progress bar */}
                        <div
                            aria-hidden="true"
                            className="mt-7 h-1 w-40 overflow-hidden rounded-full bg-primary-foreground/15 sm:w-48"
                        >
                            <motion.div
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{
                                    duration: LOADER_DURATION_MS / 1000 - 0.1,
                                    ease: EASE_OUT_EXPO,
                                }}
                                className="h-full origin-left rounded-full bg-accent"
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
