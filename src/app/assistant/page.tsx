"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Bot, Send } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export default function AssistantPage() {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            role: "assistant",
            text: "Ask about Phirivo, get help with the marketplace, or ask a general question.",
        },
    ]);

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

    function sendMessage(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const text = message.trim();
        if (!text) return;
        setMessages((current) => [
            ...current,
            { role: "user", text },
        ]);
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

    return (
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="size-5" />
                </span>
                <div>
                    <p className="text-xs font-medium tracking-normal text-primary">
                        Marketplace and general help
                    </p>
                    <h1 className="font-display text-3xl font-bold">
                        Phirivo Assistant
                    </h1>
                </div>
            </div>

            <div className="mt-6 h-128 overflow-y-auto rounded-xl border border-border bg-card p-4">
                <div className="space-y-3">
                    {messages.map((item, index) => (
                        <div
                            key={`${item.role}-${index}`}
                            className={
                                item.role === "user"
                                    ? "ml-auto max-w-[85%] rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground"
                                    : "max-w-[85%] rounded-xl bg-muted px-4 py-3 text-sm"
                            }
                        >
                            <p className="whitespace-pre-wrap">{item.text}</p>
                            {item.recommendations?.length ? (
                                <div className="mt-3 space-y-2">
                                    {item.recommendations.map((listing) => (
                                        <Link
                                            key={listing.id}
                                            href={`/listings/${listing.id}`}
                                            className="block rounded-lg border border-border bg-card p-3 text-card-foreground transition-colors hover:bg-muted"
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
                        <div className="max-w-[85%] rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                            Thinking...
                        </div>
                    )}
                </div>
            </div>

            <form onSubmit={sendMessage} className="mt-4 flex gap-2">
                <Input
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Ask about Phirivo or anything else..."
                    disabled={chatMutation.isPending}
                />
                <Button
                    type="submit"
                    size="icon"
                    disabled={chatMutation.isPending}
                >
                    <Send />
                </Button>
            </form>
        </main>
    );
}
