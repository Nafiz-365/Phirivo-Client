"use client";

import { MessageSquareText, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetPortal,
    SheetTrigger,
} from "@/components/ui/sheet";
import { AssistantChat } from "./AssistantChat";

export function FloatingAssistant() {
    return (
        <Sheet>
            <SheetTrigger
                render={
                    <motion.button
                        type="button"
                        initial={{ opacity: 0, scale: 0.9, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.25 }}
                        whileHover={{ y: -2, scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        aria-label="Open Phirivo AI assistant"
                        data-floating-assistant
                        className="fixed right-4 bottom-4 z-50 flex cursor-pointer items-center gap-2.5 rounded-full bg-primary p-2 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/30 ring-1 ring-primary-foreground/15 transition-[background-color,bottom] duration-200 hover:bg-primary/95 motion-reduce:transition-none sm:right-5 sm:bottom-5 sm:pr-5 print:hidden"
                    >
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                            <MessageSquareText
                                aria-hidden="true"
                                className="size-4.5"
                                strokeWidth={1.9}
                            />
                        </span>
                        <span className="hidden sm:inline">Ask Phirivo AI</span>
                    </motion.button>
                }
            />
            <SheetPortal>
                <SheetBackdrop className="bg-black/30 backdrop-blur-[2px]" />
                <SheetContent
                    side="right"
                    className="h-dvh w-full max-w-full border-l border-border p-0 sm:w-108 sm:rounded-l-2xl"
                >
                    <DialogPrimitive.Title className="sr-only">
                        Phirivo AI Assistant
                    </DialogPrimitive.Title>
                    <AssistantChat
                        className="sm:rounded-l-2xl"
                        closeAction={
                            <SheetClose
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Close Phirivo AI assistant"
                                        className="size-8 rounded-full text-primary-foreground/85 hover:bg-primary-foreground/15 hover:text-primary-foreground"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </Button>
                                }
                            />
                        }
                    />
                </SheetContent>
            </SheetPortal>
        </Sheet>
    );
}
