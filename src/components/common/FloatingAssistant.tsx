"use client";

import { MessageSquareText, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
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
                    <Button
                        size="lg"
                        className="fixed right-5 bottom-5 z-50 h-auto gap-2.5 rounded-full bg-primary py-2 pr-5 pl-2 text-sm font-semibold text-accent shadow-xl shadow-primary/25 hover:bg-primary/95"
                    >
                        <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-accent text-primary">
                            <MessageSquareText
                                aria-hidden="true"
                                className="size-4.5"
                                strokeWidth={1.5}
                            />
                        </span>
                        Ask Phirivo AI
                    </Button>
                }
            />
            <SheetPortal>
                <SheetBackdrop />
                <SheetContent side="right" className="w-[min(92vw,28rem)] p-0">
                    <DialogPrimitive.Title className="sr-only">
                        Phirivo Assistant
                    </DialogPrimitive.Title>
                    <SheetClose
                        render={
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Close Phirivo Assistant"
                                className="absolute top-3 right-3 z-10"
                            >
                                <X aria-hidden="true" />
                            </Button>
                        }
                    />
                    <AssistantChat className="h-full min-h-0 rounded-none border-0" />
                </SheetContent>
            </SheetPortal>
        </Sheet>
    );
}
