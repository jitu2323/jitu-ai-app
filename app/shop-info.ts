import { cloudList, cloudPut } from "../lib/cloud";
import { getCurrentUserId, userStorageKey } from "../lib/user-storage";

export type ShopInfo = {
  name: string;
  sells: string;
  phone: string;
  delivery: string;
};

export const emptyShop: ShopInfo = {
  name: "",
  sells: "",
  phone: "",
  delivery: "",
};

async function storageKey(): Promise<string | null> {
  const userId = await getCurrentUserId();
  return userId ? userStorageKey("jitu-shop-info", userId) : null;
}

function readShop(key: string): ShopInfo {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyShop;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyShop;
    return { ...emptyShop, ...parsed };
  } catch {
    return emptyShop;
  }
}

export async function loadShop(): Promise<ShopInfo> {
  const key = await storageKey();
  return key ? readShop(key) : emptyShop;
}

export async function saveShop(info: ShopInfo): Promise<boolean> {
  const key = await storageKey();
  if (!key) return false;
  try {
    localStorage.setItem(key, JSON.stringify(info));
    return true;
  } catch {
    return false;
  }
}

export async function pullShop(): Promise<ShopInfo | null> {
  const key = await storageKey();
  if (!key) return null;
  const items = await cloudList("shop");
  if (items === null) return null;
  const main = items.find((item) => item.id === "main");
  if (!main) {
    const local = readShop(key);
    if (local.name || local.sells || local.phone || local.delivery) {
      await cloudPut("shop", "main", local);
    }
    return local;
  }
  const info: ShopInfo = { ...emptyShop, ...(main.data as Partial<ShopInfo>) };
  try {
    localStorage.setItem(key, JSON.stringify(info));
  } catch {
    // Cloud copy remains available if browser storage is unavailable.
  }
  return info;
}

export async function pushShop(info: ShopInfo): Promise<boolean> {
  return cloudPut("shop", "main", info);
}
