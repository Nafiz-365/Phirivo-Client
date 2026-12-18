export const queryKeys = {
    categories: {
        all: ["categories"] as const,
    },
    listings: {
        all: ["listings"] as const,
        browse: (filters: Record<string, unknown>) =>
            ["listings", "browse", filters] as const,
        detail: (id: string) => ["listings", "detail", id] as const,
        featured: ["listings", "featured"] as const,
        mine: ["listings", "mine"] as const,
    },
    orders: {
        mine: ["orders", "mine"] as const,
        detail: (id: string) => ["orders", "detail", id] as const,
        sales: ["orders", "sales"] as const,
    },
    sellerApplications: {
        me: ["seller-applications", "me"] as const,
        all: ["seller-applications", "all"] as const,
    },
    profile: {
        me: ["profile", "me"] as const,
    },
} as const;
