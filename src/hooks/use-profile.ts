"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import type { MyProfile, ProfilePatch } from "@/lib/profile";
import { bffGet, bffPatch } from "@/lib/server-api";

export const profileQueryKey = ["profile", "me"] as const;

export function useMyProfile() {
    return useQuery({
        queryKey: profileQueryKey,
        queryFn: () => bffGet<{ user: MyProfile }>("/users/me"),
    });
}

export function useUpdateMyProfile() {
    const queryClient = useQueryClient();
    const { refreshSession } = useAuth();

    return useMutation({
        mutationFn: (patch: ProfilePatch) =>
            bffPatch<{ success: boolean; shopSlug?: string }>(
                "/users/me",
                patch,
            ),
        onSuccess: async (result, patch) => {
            queryClient.setQueryData<{ user: MyProfile }>(
                profileQueryKey,
                (current) =>
                    current
                        ? {
                              user: {
                                  ...current.user,
                                  ...patch,
                                  ...(result.shopSlug
                                      ? { shopSlug: result.shopSlug }
                                      : {}),
                              },
                          }
                        : current,
            );
            void queryClient.invalidateQueries({
                queryKey: profileQueryKey,
            });
            await refreshSession().catch(() => undefined);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Could not update your profile.");
        },
    });
}

export function useProfileDraft<T extends Record<string, string>>(
    baseline: T,
) {
    const [draft, setDraft] = useState<T | null>(null);
    const values = draft ?? baseline;
    const isDirty = (
        Object.keys(baseline) as Array<keyof T>
    ).some((key) => values[key] !== baseline[key]);

    function setField<K extends keyof T>(key: K, value: T[K]) {
        setDraft((current) => ({
            ...(current ?? baseline),
            [key]: value,
        }));
    }

    function reset() {
        setDraft(null);
    }

    return { values, setField, isDirty, reset };
}
