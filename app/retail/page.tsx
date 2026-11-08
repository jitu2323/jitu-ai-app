import type { Metadata } from "next";
import RetailWorkspace from "./retail-workspace";

export const metadata: Metadata = { title: "Retail Business OS", description: "Run retail sales, stock, orders and accounts with JITU AI." };

export default function RetailPage() {
  return <RetailWorkspace />;
}
