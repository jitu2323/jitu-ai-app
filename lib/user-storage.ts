export async function getCurrentUserId(): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    return typeof data.user?.id === "string" ? data.user.id : null;
  } catch {
    return null;
  }
}

export function userStorageKey(key: string, userId: string): string {
  return "jitu-user-" + userId + "-" + key;
}
