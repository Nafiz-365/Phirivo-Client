const configuredSiteUrl =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const siteUrl = new URL(configuredSiteUrl);

export const SITE_NAME = "Phirivo";
export const SITE_DEFAULT_TITLE = "Phirivo | Community Buy & Sell Marketplace";
export const SITE_DESCRIPTION =
    "Buy and sell pre-owned goods from verified sellers in your community. Phirivo gives good things a second life.";
