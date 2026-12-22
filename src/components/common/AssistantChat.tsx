"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { MessageSquareText, Send } from "lucide-react";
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
    role: "user" | "assistant";
    text: string;
    recommendations?: ListingRecommendation[];
}

interface ChatHistoryEntry {
    role: "user" | "assistant";
    text: string;
}

const suggestions = [
    "Find a used iPhone under 30,000 BDT",
    "Best listings for a student budget",
    "How do seller applications work?",
    "What should I check before buying?",
];

export function AssistantChat({ className }: { className?: string }) {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            role: "assistant",
            text: "Ask about a listing, a budget, or how Phirivo works",
        },
    ]);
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
                    role: "assistant",
                    text: error.message,
                },
            ]);
        },
    });

    useEffect(() => {
        const chat = chatScrollRef.current;
        if (messages.length > 1 && chat) {
            chat.scrollTop = chat.scrollHeight;
        }
    }, [messages, chatMutation.isPending]);

    function sendMessage(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const text = message.trim();
        if (!text) return;
        setMessages((current) => [...current, { role: "user", text }]);
        setMessage("");
        const history = messages
            .slice(1)
            .slice(-8)
            .map(({ role, text: previousText }) => ({
                role,
                text: previousText,
            }));
        chatMutation.mutate({ text, history });
    }

    function sendSuggestion(text: string) {
        setMessages((current) => [...current, { role: "user", text }]);
        const history = messages
            .slice(1)
            .slice(-8)
            .map(({ role, text: previousText }) => ({
                role,
                text: previousText,
            }));
        chatMutation.mutate({ text, history });
    }

    return (
        <section
            aria-label="Phirivo Assistant chat"
            className={cn(
                "flex min-h-155 flex-col overflow-hidden rounded-xl border border-border bg-card",
                className,
            )}
        >
            <header className="flex items-center gap-3 border-b border-border px-5 py-4 pr-14">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <MessageSquareText
                        aria-hidden="true"
                        className="size-4.5"
                        strokeWidth={1.5}
                    />
                </span>
                <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold">
                        Phirivo Assistant
                    </h2>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-primary"
                        />
                        Approved listing data
                    </p>
                </div>
            </header>

            <div
                ref={chatScrollRef}
                className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
            >
                <div className="space-y-4">
                    {messages.map((item, index) => (
                        <div
                            key={`${item.role}-${index}`}
                            className={
                                item.role === "user"
                                    ? "ml-auto max-w-[88%] rounded-lg rounded-br-sm bg-primary px-4 py-3 text-sm text-primary-foreground"
                                    : "max-w-[88%] rounded-lg rounded-bl-sm bg-muted px-4 py-3 text-sm"
                            }
                        >
                            <p className="whitespace-pre-wrap leading-6">
                                {item.text}
                            </p>
                            {item.recommendations?.length ? (
                                <div className="mt-3 grid gap-2">
                                    {item.recommendations.map((listing) => (
                                        <Link
                                            key={listing.id}
                                            href={`/listings/${listing.id}`}
                                            className="block rounded-lg border border-border bg-background p-3 transition-colors hover:bg-muted"
                                        >
                                            <span className="font-display font-semibold">
                                                {listing.title}
                                            </span>
                                            <span className="mt-1 block font-medium text-primary">
                                                {listing.price.toLocaleString(
                                                    "en-BD",
                                                )}{" "}
                                                BDT
                                            </span>
                                            <span className="mt-1 block text-xs text-muted-foreground">
                                                {listing.condition} ·{" "}
                                                {listing.category} ·{" "}
                                                {listing.location}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ))}
                    {chatMutation.isPending && (
                        <div className="max-w-[88%] rounded-lg rounded-bl-sm bg-muted px-4 py-3 text-sm text-muted-foreground">
                            Finding listings...
                        </div>
                    )}
                </div>
            </div>

            {messages.length === 1 && (
                <div className="border-t border-border px-4 py-4 sm:px-6">
                    <p className="mb-3 text-xs font-medium text-muted-foreground">
                        Ask about
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {suggestions.map((suggestion) => (
                            <button
                                key={suggestion}
                                type="button"
                                disabled={chatMutation.isPending}
                                onClick={() => sendSuggestion(suggestion)}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-left text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60"
                            >
                                {suggestion}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="border-t border-border bg-card px-4 py-4 sm:px-6">
                <form
                    onSubmit={sendMessage}
                    className="flex gap-2 rounded-lg border border-border bg-background p-2"
                >
                    <Input
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder="Ask about listings or Phirivo"
                        disabled={chatMutation.isPending}
                        className="h-10 border-0 bg-transparent shadow-none focus-visible:ring-0"
                    />
                    <Button
                        type="submit"
                        size="icon"
                        disabled={
                            chatMutation.isPending || message.trim().length < 2
                        }
                        aria-label="Send message"
                    >
                        <Send aria-hidden="true" />
                    </Button>
                </form>
                <p className="mt-2 text-center text-xs text-muted-foreground">
                    Replies use approved marketplace listings
                </p>
            </div>
        </section>
    );
}
