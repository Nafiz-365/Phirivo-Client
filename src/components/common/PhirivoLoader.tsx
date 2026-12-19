"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { PhirivoMark } from "./PhirivoMark";

export function PhirivoLoader() {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setIsVisible(false), 650);
        return () => clearTimeout(timer);
    }, []);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    key="phirivo-loader"
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-primary"
                    aria-hidden="true"
                >
                    <PhirivoMark className="size-20" tone="on-brand" />
                    <h1 className="mt-5 font-display text-3xl font-bold text-primary-foreground">
                        Phirivo
                    </h1>
                    <p className="mt-2 text-sm text-primary-foreground/70">
                        Give it a second life
                    </p>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
