export type CloudItem = { id: string; data: unknown; updated_at: string };

export async function cloudList(kind: string): Promise<CloudItem[] | null> {
  try {
    const res = await fetch("/api/data?kind=" + encodeURIComponent(kind));
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json.items) ? (json.items as CloudItem[]) : null;
  } catch {
    return null;
  }
}

export async function cloudPut(
  kind: string,
  id: string,
  data: unknown
): Promise<boolean> {
  try {
    const res = await fetch("/api/data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, data }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function cloudDelete(kind: string, id: string): Promise<boolean> {
  try {
    const res = await fetch(
      "/api/data?kind=" +
        encodeURIComponent(kind) +
        "&id=" +
        encodeURIComponent(id),
      { method: "DELETE" }
    );
    return res.ok;
  } catch {
    return false;
  }
}