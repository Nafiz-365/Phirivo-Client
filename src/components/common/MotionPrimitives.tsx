"use client";

import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "motion/react";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Reveal({
    children,
    delay = 0,
    y = 20,
    x = 0,
    className,
}: {
    children: ReactNode;
    delay?: number;
    y?: number;
    x?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y, x }}
            whileInView={{ opacity: 1, y: 0, x: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{
                duration: 0.55,
                delay,
                ease: EASE_OUT_EXPO,
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function StaggerContainer({
    children,
    className,
    staggerDelay = 0.07,
}: {
    children: ReactNode;
    className?: string;
    staggerDelay?: number;
}) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: "some" }}
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: staggerDelay,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

interface StaggerItemProps extends HTMLMotionProps<"div"> {
    children: ReactNode;
    y?: number;
}

export function StaggerItem({
    children,
    y = 18,
    className,
    ...props
}: StaggerItemProps) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y, scale: 0.98 },
                visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                        duration: 0.45,
                        ease: EASE_OUT_EXPO,
                    },
                },
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}
