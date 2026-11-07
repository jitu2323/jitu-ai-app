"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cloudDelete, cloudList, cloudPut } from "./cloud";
import { getCurrentUserId, userStorageKey } from "./user-storage";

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
    // Storage may be blocked or full.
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
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const ref = useRef<T[]>([]);

  useEffect(() => {
    let cancelled = false;
    getCurrentUserId().then((uid) => {
      if (cancelled) return;
      if (!uid) {
        setStatus("Please log in to access your records.");
        return;
      }
      setStorageKey(userStorageKey(localKey, uid));
    });
    return () => {
      cancelled = true;
    };
  }, [localKey]);

  const commit = useCallback(
    (next: T[]) => {
      ref.current = next;
      setItems(next);
      if (storageKey) writeLocal(storageKey, next);
    },
    [storageKey]
  );

  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    const local = readLocal<T>(storageKey);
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

      // Only retry explicitly pending offline changes. Never bulk-import an
      // unverified browser cache into a newly signed-in account.
      const toUpload = local.filter((item) => item.pending);
      const map = new Map<string, T>();
      for (const item of remote) {
        map.set(item.id, { ...(item.data as T), id: item.id, pending: false });
      }
      for (const item of toUpload) map.set(item.id, item);

      const results = await Promise.all(
        toUpload.map((item) => cloudPut(kind, item.id, strip(item)))
      );
      if (cancelled) return;
      toUpload.forEach((item, index) => {
        map.set(item.id, { ...item, pending: !results[index] });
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
  }, [kind, storageKey, commit]);

  const clearPending = useCallback(
    (id: string) => {
      commit(ref.current.map((item) => (item.id === id ? { ...item, pending: false } : item)));
    },
    [commit]
  );

  const add = useCallback(
    async (item: T) => {
      if (!storageKey) {
        setStatus("Please wait until your account is ready.");
        return;
      }
      commit([{ ...item, pending: true }, ...ref.current]);
      const ok = await cloudPut(kind, item.id, strip(item));
      if (ok) {
        clearPending(item.id);
        setStatus("Synced");
      } else {
        setStatus("Saved on this device. It will sync when the cloud is reachable.");
      }
    },
    [kind, storageKey, commit, clearPending]
  );

  const update = useCallback(
    async (id: string, patch: Partial<T>) => {
      if (!storageKey) {
        setStatus("Please wait until your account is ready.");
        return;
      }
      const current = ref.current.find((item) => item.id === id);
      if (!current) return;
      const updated = { ...current, ...patch, pending: true } as T;
      commit(ref.current.map((item) => (item.id === id ? updated : item)));
      const ok = await cloudPut(kind, id, strip(updated));
      if (ok) {
        clearPending(id);
        setStatus("Synced");
      } else {
        setStatus("Saved on this device. It will sync when the cloud is reachable.");
      }
    },
    [kind, storageKey, commit, clearPending]
  );

  const remove = useCallback(
    async (id: string) => {
      if (!storageKey) {
        setStatus("Please wait until your account is ready.");
        return;
      }
      const ok = await cloudDelete(kind, id);
      if (!ok) {
        setStatus("Could not delete from the cloud. Please try again.");
        return;
      }
      commit(ref.current.filter((item) => item.id !== id));
      setStatus("Synced");
    },
    [kind, storageKey, commit]
  );

  return { items, status, add, update, remove };
}
