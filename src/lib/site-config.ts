import type { Metadata } from "next";

const configuredSiteUrl =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const siteUrl = new URL(configuredSiteUrl);

export const SITE_NAME = "Phirivo";
export const SITE_DEFAULT_TITLE = "Phirivo | Community Buy & Sell Marketplace";
export const SITE_DESCRIPTION =
    "Buy and sell pre-owned goods from verified sellers in your community. Phirivo gives good things a second life.";

export const HOME_TITLE = "Buy & Sell Pre-Owned Goods in Your Community";
export const HOME_DESCRIPTION =
    "Phirivo is a trusted marketplace for pre-owned goods — verified sellers, moderated listings, secure payments, and community reviews.";

export function createPageMetadata(
    title: string,
    description: string,
    canonical: string,
): Metadata {
    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            title,
            description,
            url: canonical,
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/opengraph-image"],
        },
    };
}
