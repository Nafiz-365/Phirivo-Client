const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

// ─── Public API (direct to Express, no auth) ────────────────────────────────

export interface ApiCategory {
    _id: string;
    name: string;
    description: string;
    image: string;
    isActive: boolean;
}

export async function fetchCategories(): Promise<ApiCategory[]> {
    const res = await fetch(`${API_BASE}/categories`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch categories");
    const data = await res.json();
    return data.categories ?? data;
}

// ─── BFF helpers (authenticated calls) ──────────────────────────────────────

const BFF = "/api/backend";

export async function bffGet<T>(
    path: string,
    opts?: { signal?: AbortSignal },
): Promise<T> {
    const res = await fetch(`${BFF}${path}`, {
        cache: "no-store",
        signal: opts?.signal,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
            (err as { error?: string }).error || `GET ${path} failed`,
        );
    }
    if (res.status === 204) return undefined as T;
    return res.json();
}

export async function bffPost<T>(
    path: string,
    body: unknown,
    opts?: { signal?: AbortSignal },
): Promise<T> {
    const res = await fetch(`${BFF}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: opts?.signal,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
            (err as { error?: string }).error || `POST ${path} failed`,
        );
    }
    return res.json();
}

export async function bffPatch<T>(
    path: string,
    body?: unknown,
    opts?: { signal?: AbortSignal },
): Promise<T> {
    const res = await fetch(`${BFF}${path}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
        signal: opts?.signal,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
            (err as { error?: string }).error || `PATCH ${path} failed`,
        );
    }
    if (res.status === 204) return undefined as T;
    return res.json();
}

export async function bffDelete<T>(
    path: string,
    opts?: { signal?: AbortSignal },
): Promise<T> {
    const res = await fetch(`${BFF}${path}`, {
        method: "DELETE",
        signal: opts?.signal,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
            (err as { error?: string }).error || `DELETE ${path} failed`,
        );
    }
    if (res.status === 204) return undefined as T;
    return res.json();
}
