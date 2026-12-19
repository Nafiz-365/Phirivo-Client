import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function ContactPage() {
    return (
        <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-glow">
                Contact
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold">Talk to Phirivo</h1>
            <div className="mt-8 grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
                <div className="space-y-4">
                    <div className="flex gap-3 rounded-xl border border-border p-4">
                        <Mail className="mt-0.5 size-5 text-brand" />
                        <div>
                            <p className="font-semibold">Email</p>
                            <p className="text-sm text-muted-foreground">hello@phirivo.com</p>
                        </div>
                    </div>
                    <div className="flex gap-3 rounded-xl border border-border p-4">
                        <Phone className="mt-0.5 size-5 text-brand" />
                        <div>
                            <p className="font-semibold">Phone</p>
                            <p className="text-sm text-muted-foreground">+880 1700 000000</p>
                        </div>
                    </div>
                    <div className="flex gap-3 rounded-xl border border-border p-4">
                        <MapPin className="mt-0.5 size-5 text-brand" />
                        <div>
                            <p className="font-semibold">Office</p>
                            <p className="text-sm text-muted-foreground">Dhaka, Bangladesh</p>
                        </div>
                    </div>
                </div>
                <form className="space-y-4 rounded-xl border border-border bg-card p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input placeholder="Your name" aria-label="Your name" />
                        <Input type="email" placeholder="Email address" aria-label="Email address" />
                    </div>
                    <Input placeholder="Subject" aria-label="Subject" />
                    <Textarea placeholder="How can we help?" aria-label="Message" className="min-h-32" />
                    <Button type="button" className="w-full">Send Message</Button>
                </form>
            </div>
        </main>
    );
}
