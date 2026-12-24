import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { PhirivoLoader } from "@/components/common/PhirivoLoader";
import {
    SITE_DEFAULT_TITLE,
    SITE_DESCRIPTION,
    SITE_NAME,
    siteUrl,
} from "@/lib/site-config";
import { Providers } from "./providers";
import { AuthProvider } from "@/context/AuthContext";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { cn } from "@/lib/utils";
import { SiteChrome } from "@/components/common/SiteChrome";
import { FloatingAssistant } from "@/components/common/FloatingAssistant";

const spaceGrotesk = Space_Grotesk({
    variable: "--font-space-grotesk",
    subsets: ["latin"],
    display: "swap",
});

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
    display: "swap",
});

export const metadata: Metadata = {
    metadataBase: siteUrl,
    title: {
        default: SITE_DEFAULT_TITLE,
        template: "%s | Phirivo",
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    openGraph: {
        type: "website",
        siteName: SITE_NAME,
        locale: "en_US",
        title: SITE_DEFAULT_TITLE,
        description: SITE_DESCRIPTION,
        images: ["/opengraph-image"],
    },
    twitter: {
        card: "summary_large_image",
        title: SITE_DEFAULT_TITLE,
        description: SITE_DESCRIPTION,
        images: ["/opengraph-image"],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
        },
    },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            data-scroll-behavior="smooth"
            suppressHydrationWarning
            className={cn("h-full", "antialiased", "scroll-smooth", spaceGrotesk.variable, inter.variable, "font-sans")}
        >
            <body
                suppressHydrationWarning
                className="min-h-full flex flex-col bg-background text-foreground"
            >
                <Providers>
                    <AuthProvider>
                        <NotificationsProvider>
                            <SiteChrome>{children}</SiteChrome>
                            <FloatingAssistant />
                            <Toaster
                                position="top-right"
                                richColors
                                closeButton
                            />
                            <PhirivoLoader />
                        </NotificationsProvider>
                    </AuthProvider>
                </Providers>
            </body>
        </html>
    );
}
