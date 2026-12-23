export const PROFILE_LIMITS = {
    nameMin: 2,
    nameMax: 120,
    phoneMax: 30,
    addressMax: 500,
    businessNameMax: 120,
    businessDescriptionMax: 2000,
    shopTaglineMax: 100,
    shopLocationMax: 100,
} as const;

export interface MyProfile {
    _id?: string;
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    phone?: string | null;
    address?: string | null;
    businessName?: string | null;
    businessDescription?: string | null;
    shopBanner?: string | null;
    shopTagline?: string | null;
    shopSlug?: string | null;
    shopLocation?: string | null;
    role?: string | null;
    sellerStatus?: string | null;
    createdAt?: string | null;
}

export interface ProfilePatch {
    name?: string;
    image?: string;
    phone?: string;
    address?: string;
    businessName?: string;
    businessDescription?: string;
    shopBanner?: string;
    shopTagline?: string;
    shopLocation?: string;
}

export function getInitials(value?: string | null, fallback = "P") {
    const initials = (value || "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
    return initials || fallback;
}

export function formatProfileMonthYear(value?: string | null) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
    });
}

export function formatBdt(amount: number) {
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    return `${safeAmount.toLocaleString("en-BD", {
        maximumFractionDigits: 2,
    })} BDT`;
}
