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