"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Bot, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bffPost } from "@/lib/server-api";

interface ChatMessage {
    role: "user" | "assistant";
    text: string;
}

export default function AssistantPage() {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            role: "assistant",
            text: "Tell me what you are looking for, and I’ll help you find suitable Phirivo listings.",
        },
    ]);

    const chatMutation = useMutation({
        mutationFn: (text: string) =>
            bffPost<{ reply: string }>("/ai/chat", { message: text }),
        onSuccess: (result) => {
            setMessages((current) => [
                ...current,
                { role: "assistant", text: result.reply },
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
        chatMutation.mutate(text);
    }

    return (
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="size-5" />
                </span>
                <div>
                    <p className="text-xs font-medium tracking-normal text-primary">
                        AI shopping help
                    </p>
                    <h1 className="font-display text-3xl font-bold">
                        Bechedaw Assistant
                    </h1>
                </div>
            </div>

            <div className="mt-6 h-[32rem] overflow-y-auto rounded-xl border border-border bg-card p-4">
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
                            {item.text}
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
                    placeholder="I need a used iPhone under 30000 BDT in Dhaka..."
                    disabled={chatMutation.isPending}
                />
                <Button type="submit" size="icon" disabled={chatMutation.isPending}>
                    <Send />
                </Button>
            </form>
        </main>
    );
}
