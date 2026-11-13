export const AUTH_PROVIDER_IDS = ["google", "github", "facebook"] as const;

export type AuthProviderId = (typeof AUTH_PROVIDER_IDS)[number];
export type AuthProviderFlags = Record<AuthProviderId, boolean>;

export function parseAuthProviderFlags(settings: unknown): AuthProviderFlags | null {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return null;
  const external = (settings as { external?: unknown }).external;
  if (!external || typeof external !== "object" || Array.isArray(external)) return null;

  const providers = external as Record<string, unknown>;
  return {
    google: providers.google === true,
    github: providers.github === true,
    facebook: providers.facebook === true,
  };
}

export async function getAuthProviderFlags(): Promise<AuthProviderFlags | null> {
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
  if (!base || !key) return null;

  try {
    const response = await fetch(base + "/auth/v1/settings", {
      headers: { apikey: key, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return parseAuthProviderFlags(await response.json());
  } catch {
    return null;
  }
}
