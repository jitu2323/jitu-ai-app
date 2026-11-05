"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cloudDelete, cloudList, cloudPut } from "./cloud";

type WithId = { id: string; pending?: boolean };

function readLocal<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeLocal<T>(key: string, list: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // storage blocked or full: ignore
  }
}

function strip<T extends WithId>(item: T): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...item };
  delete copy.pending;
  return copy;
}

export function useSynced<T extends WithId>(kind: string, localKey: string) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState("Loading...");
  const ref = useRef<T[]>([]);

  const commit = useCallback(
    (next: T[]) => {
      ref.current = next;
      setItems(next);
      writeLocal(localKey, next);
    },
    [localKey]
  );

  useEffect(() => {
    let cancelled = false;
    const local = readLocal<T>(localKey);
    ref.current = local;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(local);

    (async () => {
      const remote = await cloudList(kind);
      if (cancelled) return;
      if (remote === null) {
        setStatus("Offline: saved on this device only");
        return;
      }

      const toUpload =
        remote.length === 0 ? local : local.filter((l) => l.pending);
      const map = new Map<string, T>();
      for (const r of remote) {
        map.set(r.id, { ...(r.data as T), id: r.id, pending: false });
      }
      for (const l of toUpload) map.set(l.id, l);

      const results = await Promise.all(
        toUpload.map((l) => cloudPut(kind, l.id, strip(l)))
      );
      if (cancelled) return;
      toUpload.forEach((l, i) => {
        map.set(l.id, { ...l, pending: !results[i] });
      });

      const merged = Array.from(map.values()).sort((a, b) =>
        b.id.localeCompare(a.id)
      );
      commit(merged);
      setStatus(
        results.every(Boolean) ? "Synced" : "Some changes are waiting to sync"
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [kind, localKey, commit]);

  const clearPending = useCallback(
    (id: string) => {
      commit(ref.current.map((i) => (i.id === id ? { ...i, pending: false } : i)));
    },
    [commit]
  );

  const add = useCallback(
    async (item: T) => {
      commit([{ ...item, pending: true }, ...ref.current]);
      const ok = await cloudPut(kind, item.id, strip(item));
      if (ok) {
        clearPending(item.id);
        setStatus("Synced");
      } else {
        setStatus("Saved on this device. It will sync when the cloud is reachable.");
      }
    },
    [kind, commit, clearPending]
  );

  const update = useCallback(
    async (id: string, patch: Partial<T>) => {
      const current = ref.current.find((i) => i.id === id);
      if (!current) return;
      const updated = { ...current, ...patch, pending: true } as T;
      commit(ref.current.map((i) => (i.id === id ? updated : i)));
      const ok = await cloudPut(kind, id, strip(updated));
      if (ok) {
        clearPending(id);
        setStatus("Synced");
      } else {
        setStatus("Saved on this device. It will sync when the cloud is reachable.");
      }
    },
    [kind, commit, clearPending]
  );

  const remove = useCallback(
    async (id: string) => {
      const ok = await cloudDelete(kind, id);
      commit(ref.current.filter((i) => i.id !== id));
      setStatus(
        ok ? "Synced" : "Deleted on this device. The cloud could not be reached."
      );
    },
    [kind, commit]
  );

  return { items, status, add, update, remove };
}