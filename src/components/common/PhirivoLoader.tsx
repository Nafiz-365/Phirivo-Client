"use client";

import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";

const SESSION_KEY = "phirivo_loaded_v1";

export function PhirivoLoader() {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        // Read the external system (sessionStorage)
        const hasSeenLoader = sessionStorage.getItem(SESSION_KEY) === "1";

        // First visit → show the animation, then mark as seen and hide
        // Repeat visit → hide right away
        const hideDelay = hasSeenLoader ? 0 : 2400;

        if (!hasSeenLoader) {
            sessionStorage.setItem(SESSION_KEY, "1");
        }

        // Schedule the setState — NOT synchronous in the effect body
        // → satisfies the React Compiler "set-state-in-effect" rule
        const timer = setTimeout(() => setIsVisible(false), hideDelay);

        return () => clearTimeout(timer);
    }, []);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    key="phirivo-loader"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: "easeInOut" }}
                    className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0F3D2E]"
                    aria-hidden="true"
                >
                    {/* Soft coral glow behind logo */}
                    <motion.div
                        className="absolute h-72 w-72 rounded-full bg-[#FF6B4A]/15 blur-3xl"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                    />

                    {/* Animated mark */}
                    <motion.svg
                        viewBox="0 0 64 64"
                        className="relative h-24 w-24 sm:h-28 sm:w-28"
                        initial="hidden"
                        animate="visible"
                    >
                        {/* Stem — draws top-to-bottom */}
                        <motion.path
                            d="M 17 14 L 17 50"
                            stroke="#F5F3F0"
                            strokeWidth={6}
                            strokeLinecap="round"
                            fill="none"
                            variants={{
                                hidden: { pathLength: 0, opacity: 0 },
                                visible: { pathLength: 1, opacity: 1 },
                            }}
                            transition={{
                                duration: 0.4,
                                ease: "easeInOut",
                                delay: 0.1,
                            }}
                        />

                        {/* Bowl — draws out and back */}
                        <motion.path
                            d="M 17 14 C 35 14, 47 24, 47 36 C 47 44, 35 48, 22 48"
                            stroke="#F5F3F0"
                            strokeWidth={6}
                            strokeLinecap="round"
                            fill="none"
                            variants={{
                                hidden: { pathLength: 0, opacity: 0 },
                                visible: { pathLength: 1, opacity: 1 },
                            }}
                            transition={{
                                duration: 0.7,
                                ease: "easeInOut",
                                delay: 0.45,
                            }}
                        />

                        {/* Arrowhead — pops in after bowl */}
                        <motion.path
                            d="M 30 41 L 22 48 L 30 55"
                            stroke="#FF6B4A"
                            strokeWidth={6}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                            variants={{
                                hidden: { pathLength: 0, opacity: 0 },
                                visible: { pathLength: 1, opacity: 1 },
                            }}
                            transition={{
                                duration: 0.3,
                                ease: "easeOut",
                                delay: 1.1,
                            }}
                        />
                    </motion.svg>

                    {/* Wordmark */}
                    <motion.h1
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.45,
                            ease: "easeOut",
                            delay: 1.35,
                        }}
                        className="relative mt-6 text-3xl font-bold tracking-tight text-[#F5F3F0] sm:text-4xl"
                        style={{ fontFamily: "var(--font-space-grotesk)" }}
                    >
                        Phirivo
                    </motion.h1>

                    {/* Tagline — subtle pulse */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0, 0.85, 0.5, 0.85] }}
                        transition={{
                            delay: 1.55,
                            duration: 1.4,
                            repeat: Infinity,
                            repeatType: "mirror",
                            ease: "easeInOut",
                        }}
                        className="relative mt-2 text-[11px] font-medium uppercase tracking-[0.28em] text-[#F5F3F0]/60"
                    >
                        Give it a second life
                    </motion.p>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
