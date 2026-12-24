"use client";

import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
    ArrowUpRight,
    Check,
    Copy,
    MapPin,
    MessageSquareText,
    RotateCcw,
    Send,
    ShieldCheck,
    ShoppingBag,
    Store,
    Tag,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { bffPost } from "@/lib/server-api";

interface ListingRecommendation {
    id: string;
    title: string;
    price: number;
    condition: string;
    location: string;
    category: string;
}

interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    text: string;
    recommendations?: ListingRecommendation[];
    isError?: boolean;
}

interface ChatHistoryEntry {
    role: "user" | "assistant";
    text: string;
}

const WELCOME_MESSAGE: ChatMessage = {
    id: "welcome",
    role: "assistant",
    text: "Hi! I'm Phirivo AI. Tell me what you're looking for, your budget, or ask anything about buying and selling safely on Phirivo.",
};

const SUGGESTIONS = [
    {
        icon: Tag,
        label: "Find a used iPhone under 30,000 BDT",
    },
    {
        icon: ShoppingBag,
        label: "Best listings for a student budget",
    },
    {
        icon: Store,
        label: "How do seller applications work?",
    },
    {
        icon: ShieldCheck,
        label: "What should I check before buying?",
    },
] as const;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function createMessageId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AssistantChat({
    className,
    closeAction,
}: {
    className?: string;
    closeAction?: ReactNode;
}) {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const chatScrollRef = useRef<HTMLDivElement>(null);

    const chatMutation = useMutation({
        mutationFn: (request: {
            text: string;
            history: ChatHistoryEntry[];
        }) =>
            bffPost<{
                reply: string;
                recommendations?: ListingRecommendation[];
            }>("/ai/chat", {
                message: request.text,
                history: request.history,
            }),
        onSuccess: (result) => {
            setMessages((current) => [
                ...current,
                {
                    id: createMessageId(),
                    role: "assistant",
                    text: result.reply,
                    recommendations: result.recommendations,
                },
            ]);
        },
        onError: (error: Error) => {
            setMessages((current) => [
                ...current,
                {
                    id: createMessageId(),
                    role: "assistant",
                    text: error.message,
                    isError: true,
                },
            ]);
        },
    });

    useEffect(() => {
        const chat = chatScrollRef.current;
        if (chat) {
            chat.scrollTo({ top: chat.scrollHeight, behavior: "smooth" });
        }
    }, [messages, chatMutation.isPending]);

    function dispatchMessage(rawText: string) {
        const text = rawText.trim();
        if (text.length < 2 || chatMutation.isPending) return;

        const history = messages
            .slice(1)
            .slice(-8)
            .filter((entry) => !entry.isError)
            .map(({ role, text: previousText }) => ({
                role,
                text: previousText,
            }));

        setMessages((current) => [
            ...current,
            { id: createMessageId(), role: "user", text },
        ]);
        setMessage("");
        chatMutation.mutate({ text, history });
    }

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        dispatchMessage(message);
    }

    function handleReset() {
        chatMutation.reset();
        setMessages([WELCOME_MESSAGE]);
        setMessage("");
        setCopiedId(null);
    }

    async function handleCopy(id: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            window.setTimeout(
                () => setCopiedId((current) => (current === id ? null : current)),
                1800,
            );
        } catch {
            // Clipboard unavailable in some restricted contexts
        }
    }

    const isFreshConversation = messages.length === 1;

    return (
        <section
            aria-label="Phirivo AI assistant chat"
            className={cn(
                "flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground",
                className,
            )}
        >
            {/* Header */}
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-primary px-4 py-3.5 text-primary-foreground sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground shadow-sm">
                        <MessageSquareText
                            aria-hidden="true"
                            className="size-4.5"
                            strokeWidth={1.9}
                        />
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-semibold leading-tight">
                            Phirivo AI
                        </h2>
                        <p className="mt-0.5 truncate text-xs text-primary-foreground/75">
                            Live approved listings
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    {!isFreshConversation && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleReset}
                            aria-label="Start new chat"
                            title="New chat"
                            className="size-8 rounded-full text-primary-foreground/80 hover:bg-primary-foreground/15 hover:text-primary-foreground"
                        >
                            <RotateCcw aria-hidden="true" className="size-4" />
                        </Button>
                    )}
                    {closeAction}
                </div>
            </header>

            {/* Message list */}
            <div
                ref={chatScrollRef}
                className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5"
            >
                <div className="space-y-4">
                    <AnimatePresence initial={false}>
                        {messages.map((item) => {
                            const isUser = item.role === "user";
                            return (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                        duration: 0.28,
                                        ease: EASE_OUT,
                                    }}
                                    className={cn(
                                        "flex gap-2.5",
                                        isUser
                                            ? "justify-end"
                                            : "justify-start",
                                    )}
                                >
                                    {!isUser && (
                                        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                            <MessageSquareText
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                        </span>
                                    )}

                                    <div
                                        className={cn(
                                            "group max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6",
                                            isUser
                                                ? "rounded-br-sm bg-primary text-primary-foreground shadow-sm"
                                                : item.isError
                                                  ? "rounded-bl-sm border border-destructive/25 bg-destructive/10 text-destructive"
                                                  : "rounded-bl-sm border border-border bg-card text-foreground shadow-xs",
                                        )}
                                    >
                                        <p className="whitespace-pre-wrap wrap-break-word">
                                            {item.text}
                                        </p>

                                        {/* Grounded listing recommendation cards */}
                                        {item.recommendations?.length ? (
                                            <div className="mt-3.5 space-y-2">
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Matching listings
                                                </p>
                                                {item.recommendations.map(
                                                    (listing) => (
                                                        <Link
                                                            key={listing.id}
                                                            href={`/listings/${listing.id}`}
                                                            className="group/card block rounded-xl border border-border bg-background p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <span className="line-clamp-1 font-display text-sm font-semibold text-foreground group-hover/card:text-primary">
                                                                    {
                                                                        listing.title
                                                                    }
                                                                </span>
                                                                <ArrowUpRight
                                                                    aria-hidden="true"
                                                                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-primary"
                                                                />
                                                            </div>
                                                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                                                                <span className="font-display text-sm font-bold text-primary tabular-nums">
                                                                    {listing.price.toLocaleString(
                                                                        "en-BD",
                                                                    )}{" "}
                                                                    BDT
                                                                </span>
                                                                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                                                                    {listing.condition.replace(
                                                                        "-",
                                                                        " ",
                                                                    )}
                                                                </span>
                                                            </div>
                                                            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                                                <MapPin
                                                                    aria-hidden="true"
                                                                    className="size-3 shrink-0"
                                                                />
                                                                <span className="truncate">
                                                                    {
                                                                        listing.location
                                                                    }{" "}
                                                                    ·{" "}
                                                                    {
                                                                        listing.category
                                                                    }
                                                                </span>
                                                            </p>
                                                        </Link>
                                                    ),
                                                )}
                                            </div>
                                        ) : null}

                                        {/* Copy reply utility on assistant messages */}
                                        {!isUser &&
                                            !item.isError &&
                                            item.id !== "welcome" && (
                                                <div className="mt-2 flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void handleCopy(
                                                                item.id,
                                                                item.text,
                                                            )
                                                        }
                                                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        aria-label="Copy reply"
                                                    >
                                                        {copiedId ===
                                                        item.id ? (
                                                            <>
                                                                <Check
                                                                    aria-hidden="true"
                                                                    className="size-3 text-primary"
                                                                />
                                                                Copied
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy
                                                                    aria-hidden="true"
                                                                    className="size-3"
                                                                />
                                                                Copy
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>

                    {/* Animated typing indicator */}
                    {chatMutation.isPending && (
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-start gap-2.5"
                        >
                            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                <MessageSquareText
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            </span>
                            <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 text-xs text-muted-foreground shadow-xs">
                                <span
                                    aria-hidden="true"
                                    className="flex items-center gap-1"
                                >
                                    {[0, 1, 2].map((dot) => (
                                        <motion.span
                                            key={dot}
                                            className="size-1.5 rounded-full bg-primary/70"
                                            animate={{
                                                y: [0, -4, 0],
                                                opacity: [0.4, 1, 0.4],
                                            }}
                                            transition={{
                                                duration: 0.9,
                                                repeat: Infinity,
                                                delay: dot * 0.16,
                                                ease: "easeInOut",
                                            }}
                                        />
                                    ))}
                                </span>
                                Checking approved listings...
                            </div>
                        </motion.div>
                    )}

                    {/* Quick suggestion cards on fresh conversation */}
                    {isFreshConversation && (
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.35,
                                delay: 0.12,
                                ease: EASE_OUT,
                            }}
                            className="pt-2"
                        >
                            <p className="mb-2.5 px-1 text-xs font-semibold text-muted-foreground">
                                Try asking
                            </p>
                            <div className="grid gap-2">
                                {SUGGESTIONS.map(({ icon: Icon, label }) => (
                                    <button
                                        key={label}
                                        type="button"
                                        disabled={chatMutation.isPending}
                                        onClick={() => dispatchMessage(label)}
                                        className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-xs font-medium text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-muted/50 hover:text-primary disabled:opacity-60 sm:text-sm"
                                    >
                                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                            <Icon
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            {label}
                                        </span>
                                        <ArrowUpRight
                                            aria-hidden="true"
                                            className="size-3.5 shrink-0 text-muted-foreground opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                        />
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Composer */}
            <div className="shrink-0 border-t border-border bg-card px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
                <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 rounded-2xl border border-border bg-background p-1.5 shadow-xs transition-colors focus-within:border-primary/45 focus-within:ring-2 focus-within:ring-primary/10"
                >
                    <Input
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder="Ask about a listing or Phirivo..."
                        aria-label="Message Phirivo AI"
                        disabled={chatMutation.isPending}
                        className="h-10 min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm shadow-none focus-visible:ring-0"
                    />
                    <Button
                        type="submit"
                        size="icon"
                        disabled={
                            chatMutation.isPending || message.trim().length < 2
                        }
                        aria-label="Send message"
                        className="size-9 shrink-0 rounded-xl"
                    >
                        <Send aria-hidden="true" className="size-4" />
                    </Button>
                </form>
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                    Powered by approved marketplace listings
                </p>
            </div>
        </section>
    );
}
