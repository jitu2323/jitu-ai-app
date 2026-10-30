"use client";

import { useEffect } from "react";
import { pullShop } from "./shop-info";

export default function CloudSync() {
  useEffect(() => {
    pullShop().catch(() => {});
  }, []);
  return null;
}