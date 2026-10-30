import { cloudList, cloudPut } from "../lib/cloud";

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

const KEY = "jitu-shop-info";

export function loadShop(): ShopInfo {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyShop;
    return { ...emptyShop, ...JSON.parse(raw) };
  } catch {
    return emptyShop;
  }
}

export function saveShop(info: ShopInfo): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(info));
    return true;
  } catch {
    return false;
  }
}

export async function pullShop(): Promise<ShopInfo | null> {
  const items = await cloudList("shop");
  if (items === null) return null;
  const main = items.find((i) => i.id === "main");
  if (!main) {
    const local = loadShop();
    if (local.name || local.sells || local.phone || local.delivery) {
      await cloudPut("shop", "main", local);
    }
    return local;
  }
  const info: ShopInfo = { ...emptyShop, ...(main.data as Partial<ShopInfo>) };
  saveShop(info);
  return info;
}

export async function pushShop(info: ShopInfo): Promise<boolean> {
  return cloudPut("shop", "main", info);
}