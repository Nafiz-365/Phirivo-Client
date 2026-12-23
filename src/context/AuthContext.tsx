"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export type UserRole = "user" | "seller" | "admin";

export interface SessionUser {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    role: UserRole;
    sellerStatus: string;
    isBanned: boolean;
    phone: string;
    address: string;
    businessName: string;
    businessDescription: string;
}

interface AuthContextType {
    user: SessionUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    logout: () => Promise<void>;
    refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const { data: session, isPending, refetch } = authClient.useSession();
    const router = useRouter();

    const rawUser = session?.user as
        | {
              id: string;
              name?: string | null;
              email: string;
              image?: string | null;
              role?: UserRole | null;
              sellerStatus?: string | null;
              isBanned?: boolean | null;
              phone?: string | null;
              address?: string | null;
              businessName?: string | null;
              businessDescription?: string | null;
          }
        | undefined;

    const user: SessionUser | null = rawUser
        ? {
              id: rawUser.id,
              name: rawUser.name ?? rawUser.email,
              email: rawUser.email,
              image: rawUser.image,
              role: rawUser.role ?? "user",
              sellerStatus: rawUser.sellerStatus ?? "",
              isBanned: Boolean(rawUser.isBanned),
              phone: rawUser.phone ?? "",
              address: rawUser.address ?? "",
              businessName: rawUser.businessName ?? "",
              businessDescription: rawUser.businessDescription ?? "",
          }
        : null;

    const logout = async () => {
        try {
            await authClient.signOut();
        } finally {
            router.replace("/");
        }
    };

    const refreshSession = async () => {
        await refetch();
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                isLoading: isPending,
                logout,
                refreshSession,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return ctx;
}
