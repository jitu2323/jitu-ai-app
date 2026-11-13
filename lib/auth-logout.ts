export type AuthSession = {
  access_token?: string;
  refresh_token?: string;
};

const AUTH_COOKIE = "jitu_auth_session";

export function readAuthSession(cookieHeader: string | null): AuthSession | null {
  const cookie = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${AUTH_COOKIE}=`))
    ?.slice(AUTH_COOKIE.length + 1);

  if (!cookie) return null;

  let value = cookie;
  try {
    value = decodeURIComponent(cookie);
  } catch {
    // Keep the original cookie value and let JSON parsing fail closed below.
  }

  try {
    const session = JSON.parse(value) as AuthSession;
    return session && typeof session === "object" ? session : null;
  } catch {
    return null;
  }
}

function getAuthConfig() {
  return {
    base: (process.env.SUPABASE_URL || "").replace(/\/+$/, ""),
    key: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  };
}

async function revokeSession(base: string, key: string, accessToken: string) {
  return fetch(`${base}/auth/v1/logout?scope=local`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
}

export async function revokeCurrentSession(session: AuthSession | null) {
  const { base, key } = getAuthConfig();
  if (!base || !key || !session?.access_token) return;

  try {
    const response = await revokeSession(base, key, session.access_token);
    if (response.status !== 401 || !session.refresh_token) return;

    // An expired access token can still have an active refresh token. Rotate it,
    // then revoke the newly issued current session before clearing local state.
    const refreshed = await fetch(`${base}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!refreshed.ok) return;

    const nextSession = await refreshed.json().catch(() => null);
    if (typeof nextSession?.access_token === "string") {
      await revokeSession(base, key, nextSession.access_token);
    }
  } catch {
    // Always clear the local cookie in the route. Never log auth responses.
  }
}
