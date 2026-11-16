"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import AiThinkingIndicator from "../ai-thinking-indicator";
import AuthControls from "../auth-controls";
import { useJituTheme } from "../../lib/useJituTheme";
import { useSynced } from "../../lib/useSynced";
import { calculatePurchaseReceipt } from "../../lib/retail-purchase";
import { calculateAvailableSupplierPayment, calculateSupplierBalance, calculateTotalSupplierPayables, validateSupplierPayment } from "../../lib/retail-supplier-balances";

type ProductKind = "physical" | "digital";
type Product = { id: string; name: string; sku: string; category: string; kind?: ProductKind; trackStock?: boolean; price: number; cost: number; stock: number; reorder: number };
type Customer = { id: string; name: string; phone: string; visits: number; spend: number; due: number };
type Supplier = { id: string; name: string; phone: string };
type PurchaseReceipt = { id: string; supplierId: string; supplierName: string; productId: string; productName: string; quantity: number; unitCost: number; total: number; createdAt: string };
type LineItem = { productId: string; name: string; qty: number; price: number; cost: number; trackStock?: boolean };
type Order = { id: string; customer: string; customerId?: string; lines: LineItem[]; total: number; status: "New" | "Processing" | "Ready" | "Delivered" | "Cancelled"; payment: string; paymentStatus?: "Unpaid" | "Partial" | "Paid"; paidAmount?: number; createdAt: string };
type Entry = { id: string; title: string; customerId?: string; supplierId?: string; orderId?: string; settlementFor?: "order"; paymentMethod?: string; type: "Income" | "Expense" | "Due" | "Supplier balance" | "Supplier payment"; amount: number; status: "Pending" | "Approved" | "Dismissed"; createdAt: string };
type StockMovement = { id: string; productId: string; productName: string; kind: "Opening" | "Sale" | "Order reserved" | "Order cancelled" | "Restock" | "Purchase received"; quantity: number; reference?: string; createdAt: string };
type Workspace = { id: string; businessName: string; branch: string; language: "en" | "bn"; products: Product[]; customers: Customer[]; suppliers: Supplier[]; purchases: PurchaseReceipt[]; orders: Order[]; entries: Entry[]; stockMovements: StockMovement[] };
type BrainMessage = { role: "user" | "assistant"; text: string };
type WorkspaceSaveResult = { localSaved: boolean; cloudSynced: boolean; busy?: boolean };

const emptyWorkspace: Workspace = { id: "workspace", businessName: "My Business", branch: "Main branch", language: "en", products: [], customers: [], suppliers: [], purchases: [], orders: [], entries: [], stockMovements: [] };
function normalizeWorkspace(input: Workspace): Workspace {
  return {
    ...emptyWorkspace,
    ...input,
    products: Array.isArray(input.products) ? input.products : [],
    customers: Array.isArray(input.customers) ? input.customers : [],
    suppliers: Array.isArray(input.suppliers) ? input.suppliers : [],
    purchases: Array.isArray(input.purchases) ? input.purchases : [],
    orders: Array.isArray(input.orders) ? input.orders : [],
    entries: Array.isArray(input.entries) ? input.entries : [],
    stockMovements: Array.isArray(input.stockMovements) ? input.stockMovements : [],
  };
}
const WORKSPACE_TRANSACTION_LOCK = "workspace-transaction";
const nav = [
  { id: "overview", icon: "⌂", en: "Overview", bn: "ওভারভিউ" },
  { id: "pos", icon: "▣", en: "Retail POS", bn: "রিটেইল POS" },
  { id: "inventory", icon: "▤", en: "Inventory", bn: "ইনভেন্টরি" },
  { id: "orders", icon: "↗", en: "Orders", bn: "অর্ডার" },
  { id: "customers", icon: "♙", en: "Customers", bn: "কাস্টমার" },
  { id: "accounts", icon: "৳", en: "Accounts", bn: "হিসাব" },
  { id: "brain", icon: "✳", en: "Business Brain", bn: "বিজনেস ব্রেইন" },
  { id: "plugins", icon: "⌘", en: "Plugins", bn: "প্লাগইন" },
  { id: "settings", icon: "⚙", en: "Settings", bn: "সেটিংস" },
];
const txt = {
  en: { workspace: "BUSINESS WORKSPACE", operations: "OPERATIONS", manage: "MANAGE", intelligence: "INTELLIGENCE", setup: "Add your first product to set up this workspace.", setupDesc: "This retail workspace saves under your signed-in JITU account. Start with inventory, then record a sale.", addProduct: "Add product", startSale: "Start a sale", salesToday: "Sales recorded", orders: "Open orders", due: "Customer dues", lowStock: "Low stock", weekly: "Recent activity", needsReview: "Needs your review", noReview: "No pending approvals", modules: "Your retail workspace", products: "Products", recentOrders: "Recent orders", empty: "No records yet", search: "Search products…", name: "Product name", sku: "SKU (optional)", category: "Category", price: "Selling price (৳)", cost: "Cost (৳)", stock: "Opening stock", reorder: "Reorder at", save: "Save", cancel: "Cancel", cart: "Current sale", checkout: "Confirm & record sale", customer: "Customer (optional)", payment: "Payment method", cash: "Cash", bkash: "bKash", nagad: "Nagad", bank: "Bank / card", subtotal: "Subtotal", total: "Total", addCustomer: "Add customer", phone: "Phone (optional)", visits: "Visits", spend: "Lifetime spend", dueAmount: "Due", status: "Status", amount: "Amount", order: "Order", recordExpense: "Record expense / due", title: "Description", type: "Type", expense: "Expense", income: "Income", dueType: "Customer due", submit: "Submit for review", accountNote: "Entries are bookkeeping records only. No money is transferred. New entries need a human review.", approve: "Approve record", dismiss: "Dismiss", approvalNote: "Approval records your review; it does not send money or contact customers.", ask: "Ask about sales, purchases, inventory or orders…", send: "Ask JITU", noData: "Add products and record sales to see a grounded business snapshot.", connected: "Connected", available: "Available", language: "Language", business: "Business name", branch: "Branch name", saveSettings: "Save settings", productAdded: "Product saved", customerAdded: "Customer saved", saleSaved: "Sale recorded", entrySaved: "Entry waiting for review", sync: "Cloud sync", privacy: "Data is scoped to your signed-in JITU account.", gross: "Sales total", margin: "Estimated gross margin", all: "All", phoneHint: "Phone is optional and is not sent to the Business Brain.", noOrders: "No orders yet", orderStatus: "Update order status", confirmStatus: "Confirm this order status change?", install: "Installable PWA", integrations: "Connections are previews until provider authorization is configured." },
  bn: { workspace: "ব্যবসা ওয়ার্কস্পেস", operations: "বিক্রয় কার্যক্রম", manage: "ব্যবস্থাপনা", intelligence: "ইন্টেলিজেন্স", setup: "ওয়ার্কস্পেস শুরু করতে প্রথম পণ্যটি যোগ করুন।", setupDesc: "এই রিটেইল ওয়ার্কস্পেস আপনার সাইন-ইন করা JITU অ্যাকাউন্টে সংরক্ষিত হবে। আগে ইনভেন্টরি যোগ করে বিক্রি রেকর্ড করুন।", addProduct: "পণ্য যোগ করুন", startSale: "বিক্রি শুরু", salesToday: "রেকর্ড করা বিক্রি", orders: "চলমান অর্ডার", due: "কাস্টমারের বাকি", lowStock: "স্টক কম", weekly: "সাম্প্রতিক কার্যক্রম", needsReview: "আপনার পর্যালোচনা দরকার", noReview: "অনুমোদনের অপেক্ষায় কিছু নেই", modules: "আপনার রিটেইল ওয়ার্কস্পেস", products: "পণ্য", recentOrders: "সাম্প্রতিক অর্ডার", empty: "এখনও কোনো রেকর্ড নেই", search: "পণ্য খুঁজুন…", name: "পণ্যের নাম", sku: "SKU (ঐচ্ছিক)", category: "ক্যাটাগরি", price: "বিক্রয় মূল্য (৳)", cost: "ক্রয় মূল্য (৳)", stock: "প্রাথমিক স্টক", reorder: "এই সংখ্যায় স্টক সতর্কতা", save: "সংরক্ষণ", cancel: "বাতিল", cart: "চলতি বিক্রি", checkout: "নিশ্চিত করে বিক্রি রেকর্ড করুন", customer: "কাস্টমার (ঐচ্ছিক)", payment: "পেমেন্ট পদ্ধতি", cash: "নগদ", bkash: "বিকাশ", nagad: "নগদ", bank: "ব্যাংক / কার্ড", subtotal: "সাবটোটাল", total: "মোট", addCustomer: "কাস্টমার যোগ", phone: "ফোন (ঐচ্ছিক)", visits: "ভিজিট", spend: "মোট কেনাকাটা", dueAmount: "বাকি", status: "অবস্থা", amount: "পরিমাণ", order: "অর্ডার", recordExpense: "খরচ / বাকি লিখুন", title: "বিবরণ", type: "ধরন", expense: "খরচ", income: "আয়", dueType: "কাস্টমারের বাকি", submit: "পর্যালোচনার জন্য জমা", accountNote: "এগুলো শুধু হিসাবের রেকর্ড; কোনো টাকা পাঠানো হয় না। নতুন এন্ট্রি মানুষের পর্যালোচনার অপেক্ষায় থাকবে।", approve: "রেকর্ড অনুমোদন", dismiss: "বাদ দিন", approvalNote: "অনুমোদন মানে আপনার পর্যালোচনা রেকর্ড করা; টাকা পাঠানো বা কাস্টমারকে মেসেজ দেওয়া নয়।", ask: "বিক্রি, কেনাকাটা, স্টক বা অর্ডার নিয়ে জিজ্ঞেস করুন…", send: "JITU-কে জিজ্ঞেস", noData: "ব্যবসার তথ্যভিত্তিক উত্তর পেতে পণ্য যোগ করে বিক্রি রেকর্ড করুন।", connected: "সংযুক্ত", available: "পাওয়া যাচ্ছে", language: "ভাষা", business: "ব্যবসার নাম", branch: "শাখার নাম", saveSettings: "সেটিংস সংরক্ষণ", productAdded: "পণ্য সংরক্ষিত হয়েছে", customerAdded: "কাস্টমার সংরক্ষিত হয়েছে", saleSaved: "বিক্রি রেকর্ড হয়েছে", entrySaved: "এন্ট্রি পর্যালোচনার অপেক্ষায়", sync: "ক্লাউড সিঙ্ক", privacy: "তথ্য আপনার সাইন-ইন করা JITU অ্যাকাউন্টে সীমিত।", gross: "মোট বিক্রি", margin: "আনুমানিক মোট মার্জিন", all: "সব", phoneHint: "ফোন ঐচ্ছিক এবং Business Brain-এ পাঠানো হয় না।", noOrders: "এখনও কোনো অর্ডার নেই", orderStatus: "অর্ডারের অবস্থা বদলান", confirmStatus: "অর্ডারের অবস্থা বদলাবেন?", install: "PWA হিসেবে ইনস্টল করা যাবে", integrations: "Provider authorization যোগ না হওয়া পর্যন্ত সংযোগগুলো প্রিভিউ।" },
};

const productCopy = {
  en: { type: "Product type", physical: "Physical item", digital: "Digital product", trackStock: "Track available stock", unlimited: "Unlimited", noStockTracking: "Unlimited digital availability. Sales will not reduce stock.", stockManagedInInventory: "Use Receive stock in Inventory to change the quantity." },
  bn: { type: "পণ্যের ধরন", physical: "ভৌত পণ্য", digital: "ডিজিটাল পণ্য", trackStock: "স্টকের পরিমাণ ট্র্যাক করুন", unlimited: "সীমাহীন", noStockTracking: "ডিজিটাল পণ্য সীমাহীনভাবে পাওয়া যাবে। বিক্রি হলে স্টক কমবে না।", stockManagedInInventory: "স্টকের পরিমাণ বদলাতে Inventory থেকে স্টক যোগ করুন।" },
};

const procurementCopy = {
  en: {
    suppliers: "Suppliers", purchases: "Purchases", addSupplier: "Add supplier", receivePurchase: "Receive purchase",
    supplierName: "Supplier name", chooseSupplier: "Choose supplier", chooseProduct: "Choose a stock-tracked product",
    quantityReceived: "Quantity received", unitCost: "Unit cost (৳)", receiptTotal: "Receipt total",
    receiptNote: "Receiving updates stock and current cost and adds the receipt total to the recorded supplier balance. Record any already-sent payment separately; no money is transferred.",
    openingBalance: "Opening balance due (৳)", openingBalanceNote: "Enter the verified amount already owed. It remains pending until you approve it.",
    balanceDue: "Recorded supplier payable", recordPayment: "Record sent payment", payable: "Balance due", noBalance: "No recorded balance due",
    supplierPaymentAmount: "Amount already sent (৳)", supplierPaymentMethod: "Payment method",
    supplierBalanceNote: "Balances include only this workspace's receipts, approved opening balances and approved supplier payments. Pending entries do not change the total. This is not bank reconciliation.",
    supplierPaymentNote: "Record only a payment already sent. It waits for human review; approval reduces the JITU balance but does not transfer money.",
    supplierPaymentSaved: "Supplier payment waiting for review", openingBalanceSaved: "Opening balance waiting for review",
    supplierPaymentAmountError: "Payment is above the available recorded balance. Check pending approvals.",
    noSuppliers: "No suppliers yet", noPurchases: "No receipts yet", duplicateSupplier: "A supplier with that name and phone already exists.",
    supplierSaved: "Supplier saved", purchaseSaved: "Stock receipt saved", receivedAt: "Received",
  },
  bn: {
    suppliers: "সরবরাহকারী", purchases: "ক্রয় রেকর্ড", addSupplier: "সরবরাহকারী যোগ করুন", receivePurchase: "পণ্য গ্রহণ রেকর্ড",
    supplierName: "সরবরাহকারীর নাম", chooseSupplier: "সরবরাহকারী নির্বাচন করুন", chooseProduct: "স্টক ট্র্যাক করা পণ্য নির্বাচন করুন",
    quantityReceived: "গ্রহণ করা পরিমাণ", unitCost: "প্রতি পণ্যের ক্রয়মূল্য (৳)", receiptTotal: "মোট ক্রয়মূল্য",
    receiptNote: "পণ্য গ্রহণ করলে স্টক ও বর্তমান ক্রয়মূল্য আপডেট হবে, আর মোট রসিদ supplier-এর রেকর্ডকৃত বাকি বাড়াবে। আগে পাঠানো পেমেন্ট আলাদা করে লিখুন; কোনো টাকা পাঠানো হবে না।",
    openingBalance: "শুরুর বাকি (৳)", openingBalanceNote: "যে টাকা সত্যিই বাকি আছে তা লিখুন। অনুমোদন না হওয়া পর্যন্ত হিসাবে যোগ হবে না।",
    balanceDue: "সরবরাহকারীর রেকর্ডকৃত বাকি", recordPayment: "আগে দেওয়া পেমেন্ট লিখুন", payable: "বাকি", noBalance: "রেকর্ডকৃত বাকি নেই",
    supplierPaymentAmount: "আগে দেওয়া টাকার পরিমাণ (৳)", supplierPaymentMethod: "পেমেন্ট পদ্ধতি",
    supplierBalanceNote: "এই ওয়ার্কস্পেসে থাকা পণ্য গ্রহণ, অনুমোদিত শুরুর বাকি ও পেমেন্ট হিসাব করা হয়েছে। অপেক্ষমাণ রেকর্ড মোট বদলায় না। এটি ব্যাংক মিল নয়।",
    supplierPaymentNote: "শুধু আগে পাঠানো পেমেন্ট লিখুন। এটি মানুষের পর্যালোচনার অপেক্ষায় থাকবে; অনুমোদনে JITU-র বাকি কমবে, কিন্তু কোনো টাকা পাঠানো হবে না।",
    supplierPaymentSaved: "সরবরাহকারীর পেমেন্ট পর্যালোচনার অপেক্ষায়", openingBalanceSaved: "শুরুর বাকি পর্যালোচনার অপেক্ষায়",
    supplierPaymentAmountError: "পেমেন্টের পরিমাণ রেকর্ডকৃত বাকি থেকে বেশি। অপেক্ষমাণ পর্যালোচনা যাচাই করুন।",
    noSuppliers: "এখনও কোনো সরবরাহকারী নেই", noPurchases: "এখনও কোনো ক্রয় রেকর্ড নেই", duplicateSupplier: "এই নাম ও ফোন নম্বরে সরবরাহকারী আগে থেকেই আছে।",
    supplierSaved: "সরবরাহকারী সংরক্ষিত হয়েছে", purchaseSaved: "পণ্য গ্রহণের রেকর্ড সংরক্ষিত হয়েছে", receivedAt: "গ্রহণের সময়",
  },
};

function money(value: number, language: "en" | "bn") { return "৳" + new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD", { maximumFractionDigits: 2 }).format(value); }
function categoryLabel(value: string, language: "en" | "bn") {
  const category = value.trim();
  if (!category) return "—";
  if (language === "en") return category;
  const labels: Record<string, string> = {
    general: "সাধারণ",
    "digital products": "ডিজিটাল পণ্য",
    electronics: "ইলেকট্রনিকস",
    mobile: "মোবাইল",
    clothing: "পোশাক",
    grocery: "মুদি পণ্য",
  };
  return labels[category.toLowerCase()] ?? category;
}
function statusLabel(status: string, language: "en" | "bn") {
  if (language === "en") return status;
  const labels: Record<string, string> = {
    Delivered: "ডেলিভারি সম্পন্ন",
    Approved: "অনুমোদিত",
    Healthy: "স্টক স্বাভাবিক",
    Paid: "পরিশোধিত",
    Cancelled: "বাতিল",
    Dismissed: "বাদ দেওয়া",
    "Out of stock": "স্টক শেষ",
    "Low stock": "কম স্টক",
    Partial: "আংশিক",
    Unpaid: "অপরিশোধিত",
    New: "নতুন",
    Processing: "প্রক্রিয়াধীন",
    Ready: "প্রস্তুত",
    Pending: "অপেক্ষমাণ",
  };
  return labels[status] ?? status;
}
function entryTypeLabel(type: Entry["type"], language: "en" | "bn") {
  if (language === "en") return type;
  const labels: Record<Entry["type"], string> = {
    Income: "আয়",
    Expense: "খরচ",
    Due: "কাস্টমারের বাকি",
    "Supplier balance": "সরবরাহকারীর শুরুর বাকি",
    "Supplier payment": "সরবরাহকারীকে পেমেন্ট",
  };
  return labels[type];
}
function syncStatusLabel(status: string, language: "en" | "bn") {
  if (language === "en") return status;
  const labels: Record<string, string> = {
    "Loading...": "লোড হচ্ছে…",
    "Please log in to access your records.": "তথ্য দেখতে সাইন ইন করুন।",
    "Offline: saved on this device only": "অফলাইন: শুধু এই ডিভাইসে সংরক্ষিত",
    "Synced": "সিঙ্ক সম্পন্ন",
    "Some changes are waiting to sync": "কিছু পরিবর্তন সিঙ্কের অপেক্ষায়",
    "Saved on this device. It will sync when the cloud is reachable.": "এই ডিভাইসে সংরক্ষিত; সংযোগ এলে সিঙ্ক হবে।",
    "Please wait until your account is ready.": "অ্যাকাউন্ট প্রস্তুত হওয়া পর্যন্ত অপেক্ষা করুন।",
    "Syncing pending changes…": "অপেক্ষমাণ পরিবর্তন সিঙ্ক হচ্ছে…",
  };
  return labels[status] ?? status;
}
function tracksStock(product: { trackStock?: boolean } | undefined) { return product?.trackStock !== false; }
function productKindLabel(kind: ProductKind | undefined, language: "en" | "bn") { return kind === "digital" ? productCopy[language].digital : kind === "physical" ? productCopy[language].physical : "—"; }
function availableStockLabel(product: Product, language: "en" | "bn") { return tracksStock(product) ? product.stock.toLocaleString(language === "bn" ? "bn-BD" : "en-BD") : productCopy[language].unlimited; }
function makeId(prefix: string) { return prefix + "-" + Date.now().toString(36).toUpperCase(); }
function makeStockMovement(product: Pick<Product, "id" | "name"> | Pick<LineItem, "productId" | "name">, kind: StockMovement["kind"], quantity: number, reference?: string): StockMovement {
  const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${makeId("STK")}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, productId: "id" in product ? product.id : product.productId, productName: product.name, kind, quantity, reference, createdAt: new Date().toISOString() };
}
function orderPaymentStatus(order: Order): "Unpaid" | "Partial" | "Paid" {
  if (order.paymentStatus) return order.paymentStatus;
  return order.payment === "To collect" ? "Unpaid" : "Paid";
}
function orderPaidAmount(order: Order): number {
  if (Number.isFinite(order.paidAmount)) return Math.max(0, Number(order.paidAmount));
  return orderPaymentStatus(order) === "Paid" ? order.total : 0;
}
function stockMovementName(kind: StockMovement["kind"], language: "en" | "bn") {
  if (language === "en") return kind === "Opening" ? "Opening stock" : kind;
  return {
    Opening: "প্রাথমিক স্টক",
    Sale: "POS বিক্রি",
    "Order reserved": "অর্ডারের জন্য সংরক্ষণ",
    "Order cancelled": "বাতিল অর্ডারের স্টক ফেরত",
    Restock: "স্টক যোগ",
    "Purchase received": "ক্রয় থেকে পণ্য গ্রহণ",
  }[kind];
}

export default function RetailWorkspace() {
  const { theme, toggleTheme } = useJituTheme();
  const store = useSynced<Workspace>("retail_workspace", "jitu-retail-workspace");
  const [section, setSection] = useState("overview");
  const [workspace, setWorkspace] = useState<Workspace>(emptyWorkspace);
  const [ready, setReady] = useState(false);
  const [inventoryTab, setInventoryTab] = useState<"products" | "purchases" | "suppliers">("products");
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [supplierPaymentId, setSupplierPaymentId] = useState("");
  const [supplierPaymentSaving, setSupplierPaymentSaving] = useState(false);
  const [purchaseSaving, setPurchaseSaving] = useState(false);
  const [modal, setModal] = useState<"business" | "product" | "customer" | "entry" | "order" | "" > ("");
  const [editingProductId, setEditingProductId] = useState("");
  const [productKind, setProductKind] = useState<ProductKind>("physical");
  const [trackProductStock, setTrackProductStock] = useState(true);
  const [restockId, setRestockId] = useState("");
  const [deleteProductId, setDeleteProductId] = useState("");
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<LineItem[]>([]);
  const [saleCustomer, setSaleCustomer] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [saleConfirmOpen, setSaleConfirmOpen] = useState(false);
  const [saleSaving, setSaleSaving] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState("");
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [approvingEntries, setApprovingEntries] = useState<Set<string>>(() => new Set());
  const mutationLocks = useRef(new Set<string>());
  const [notice, setNotice] = useState("");
  const [brainInput, setBrainInput] = useState("");
  const [brainMessages, setBrainMessages] = useState<BrainMessage[]>([]);
  const [brainLoading, setBrainLoading] = useState(false);
  const [brainError, setBrainError] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");
  const [todayKey, setTodayKey] = useState("");
  const t = txt[workspace.language];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodayKey(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
  }, []);

  useEffect(() => {
    if (!store.status.includes("Loading") && store.items.length > 0) {
      const requestedId = typeof window !== "undefined" ? window.localStorage.getItem("jitu-retail-active-business") : null;
      const selected = store.items.find((item) => item.id === requestedId) || store.items.find((item) => item.id === workspace.id) || store.items[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWorkspace(normalizeWorkspace(selected)); window.localStorage.setItem("jitu-retail-active-business", selected.id); setReady(true);
    } else if (!store.status.includes("Loading") && store.status.includes("log in")) {
      setReady(false);
    } else if (!store.status.includes("Loading") && store.items.length === 0 && store.status !== "") {
      setReady(true);
    }
  }, [store.items, store.status, workspace.id]);

  async function persist(next: Workspace) {
    const result = store.items.some((item) => item.id === next.id)
      ? await store.update(next.id, next)
      : await store.add(next);
    if (result.localSaved || result.cloudSynced) {
      setWorkspace(next);
      try {
        window.localStorage.setItem("jitu-retail-active-business", next.id);
      } catch {
        // The active business hint is optional; the workspace save result is authoritative.
      }
    }
    return result;
  }
  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 2800); }
  async function persistTransaction(next: Workspace): Promise<WorkspaceSaveResult> {
    if (mutationLocks.current.has(WORKSPACE_TRANSACTION_LOCK)) {
      return { localSaved: false, cloudSynced: false, busy: true };
    }
    mutationLocks.current.add(WORKSPACE_TRANSACTION_LOCK);
    try {
      return await persist(next);
    } finally {
      mutationLocks.current.delete(WORKSPACE_TRANSACTION_LOCK);
    }
  }
  function switchBusiness(businessId: string) {
    if (mutationLocks.current.has(WORKSPACE_TRANSACTION_LOCK)) {
      notify(workspace.language === "bn" ? "সংরক্ষণ শেষ হলে ব্যবসা বদলাতে পারবেন।" : "Wait for the current save to finish before switching businesses.");
      return;
    }
    const selected = store.items.find((item) => item.id === businessId);
    if (!selected || selected.id === workspace.id) return;
    try { window.localStorage.setItem("jitu-retail-active-business", selected.id); } catch { /* The active business hint is optional. */ }
    setWorkspace(normalizeWorkspace(selected));
    setSection("overview");
    setInventoryTab("products");
    setModal("");
    setEditingProductId("");
    setRestockId("");
    setDeleteProductId("");
    setPaymentOrderId("");
    setPurchaseModalOpen(false);
    setSupplierModalOpen(false);
    setSupplierPaymentId("");
    setSaleConfirmOpen(false);
    setCart([]);
    setSaleCustomer("");
    setPayment("Cash");
    setQuery("");
    setCustomerSearch("");
    setOrderFilter("All");
    setBrainMessages([]);
    setBrainInput("");
    setBrainError("");
    setNotice("");
  }
  function notifySave(result: WorkspaceSaveResult, successMessage: string) {
    if (result.busy) {
      notify(workspace.language === "bn" ? "আরেকটি পরিবর্তন সংরক্ষণ হচ্ছে। একটু অপেক্ষা করুন।" : "Another change is being saved. Please wait.");
    } else if (result.cloudSynced) {
      notify(successMessage);
    } else if (result.localSaved) {
      notify(workspace.language === "bn" ? "এই ডিভাইসে সংরক্ষিত; অনলাইনে এলে সিঙ্ক হবে।" : "Saved on this device; it will sync when online.");
    } else {
      notify(workspace.language === "bn" ? "পরিবর্তন সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "Changes were not saved. Please try again.");
    }
  }
  const pending = workspace.entries.filter((entry) => entry.status === "Pending");
  const totalSales = workspace.orders.filter((order) => order.status === "Delivered").reduce((sum, order) => sum + order.total, 0);
  const salesToday = workspace.orders.filter((order) => order.status === "Delivered" && new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(order.createdAt)) === todayKey).reduce((sum, order) => sum + order.total, 0);
  const openOrders = workspace.orders.filter((order) => !["Delivered", "Cancelled"].includes(order.status)).length;
  const unassignedDue = workspace.entries.filter((entry) => entry.type === "Due" && entry.status === "Approved" && !entry.customerId).reduce((sum, entry) => sum + entry.amount, 0);
  const unassignedOrderPayments = workspace.entries.filter((entry) => entry.type === "Income" && entry.status === "Approved" && entry.settlementFor === "order" && !entry.customerId).reduce((sum, entry) => sum + entry.amount, 0);
  const totalDue = Math.max(0, workspace.customers.reduce((sum, customer) => sum + customer.due, 0) + unassignedDue - unassignedOrderPayments);
  const supplierPayables = calculateTotalSupplierPayables(workspace.purchases, workspace.entries);
  const margin = workspace.orders.filter((order) => order.status === "Delivered").reduce((sum, order) => sum + order.lines.reduce((lineSum, line) => lineSum + (line.price - line.cost) * line.qty, 0), 0);
  const lowStock = workspace.products.filter((product) => tracksStock(product) && product.stock <= product.reorder);
  const filteredProducts = useMemo(() => workspace.products.filter((product) => (product.name + product.sku + product.category).toLowerCase().includes(query.toLowerCase())), [workspace.products, query]);
  const filteredOrders = workspace.orders.filter((order) => orderFilter === "All" || order.status === orderFilter);
  const filteredCustomers = workspace.customers.filter((customer) => (customer.name + customer.phone).toLowerCase().includes(customerSearch.toLowerCase()));

  function openAddProduct() {
    setEditingProductId("");
    setProductKind("physical");
    setTrackProductStock(true);
    setModal("product");
  }
  function openEditProduct(product: Product) {
    setEditingProductId(product.id);
    setProductKind(product.kind || "physical");
    setTrackProductStock(product.kind === "digital" ? tracksStock(product) : true);
    setModal("product");
  }
  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const existing = workspace.products.find((item) => item.id === editingProductId);
    const name = String(form.get("name") || "").trim(), price = Number(form.get("price")), cost = Number(form.get("cost") || 0), kind: ProductKind = form.get("kind") === "digital" ? "digital" : "physical", trackStock = kind === "physical" || form.get("trackStock") === "on";
    const stock = existing ? existing.stock : trackStock ? Number(form.get("stock") || 0) : 0;
    const reorder = existing ? existing.reorder : trackStock ? Number(form.get("reorder") || 3) : 0;
    if (!name || price <= 0 || stock < 0 || cost < 0) return;
    const product: Product = { id: existing?.id || makeId("SKU"), name, sku: String(form.get("sku") || "").trim(), category: String(form.get("category") || "General"), kind, trackStock, price, cost, stock, reorder };
    const stockMovements = !existing && trackStock && stock > 0 ? [makeStockMovement(product, "Opening", stock), ...workspace.stockMovements] : workspace.stockMovements;
    const products = existing ? workspace.products.map((item) => item.id === existing.id ? product : item) : [product, ...workspace.products];
    const result = await persistTransaction({ ...workspace, products, stockMovements });
    if (!result.localSaved && !result.cloudSynced) {
      notifySave(result, "");
      return;
    }
    setModal(""); setEditingProductId("");
    notifySave(result, existing ? (workspace.language === "bn" ? "পণ্যের তথ্য আপডেট হয়েছে" : "Product updated") : t.productAdded);
  }
  async function submitBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget), name = String(form.get("business") || "").trim();
    if (!name) return;
    const next: Workspace = { ...emptyWorkspace, id: makeId("BUS"), businessName: name, branch: String(form.get("branch") || "Main branch").trim() || "Main branch", language: workspace.language };
    const result = await persistTransaction(next);
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setSection("overview"); setModal(""); notifySave(result, workspace.language === "bn" ? "নতুন ব্যবসা তৈরি হয়েছে" : "Business workspace created");
  }
  async function submitCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget), name = String(form.get("name") || "").trim();
    if (!name) return;
    const result = await persistTransaction({ ...workspace, customers: [{ id: makeId("CUS"), name, phone: String(form.get("phone") || "").trim(), visits: 0, spend: 0, due: 0 }, ...workspace.customers] });
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setModal(""); notifySave(result, t.customerAdded);
  }
  async function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const openingBalance = Number(form.get("openingBalance") || 0);
    if (!name) return;
    const openingBalanceCents = Math.round(openingBalance * 100);
    if (!Number.isFinite(openingBalance) || openingBalance < 0 || !Number.isSafeInteger(openingBalanceCents)) {
      notify(workspace.language === "bn" ? "শুরুর বাকি যাচাই করুন।" : "Check the opening balance amount.");
      return;
    }
    const normalizedName = name.toLocaleLowerCase();
    const normalizedPhone = phone.replace(/\D/g, "");
    const duplicate = workspace.suppliers.some((supplier) =>
      supplier.name.trim().toLocaleLowerCase() === normalizedName &&
      supplier.phone.replace(/\D/g, "") === normalizedPhone,
    );
    if (duplicate) {
      notify(procurementCopy[workspace.language].duplicateSupplier);
      return;
    }
    const supplierId = makeId("SUP");
    const entries = openingBalanceCents > 0
      ? [{ id: makeId("ACC"), title: `${workspace.language === "bn" ? "সরবরাহকারীর শুরুর বাকি" : "Opening supplier balance"} — ${name}`, type: "Supplier balance" as const, supplierId, amount: openingBalanceCents / 100, status: "Pending" as const, createdAt: new Date().toISOString() }, ...workspace.entries]
      : workspace.entries;
    const result = await persistTransaction({
      ...workspace,
      suppliers: [{ id: supplierId, name, phone }, ...workspace.suppliers],
      entries,
    });
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setSupplierModalOpen(false);
    notifySave(result, openingBalanceCents > 0 ? procurementCopy[workspace.language].openingBalanceSaved : procurementCopy[workspace.language].supplierSaved);
  }
  async function submitSupplierPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (supplierPaymentSaving) return;
    const supplier = workspace.suppliers.find((item) => item.id === supplierPaymentId);
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    const method = String(form.get("paymentMethod") || "Cash");
    const paymentMethod = ["Cash", "bKash", "Nagad", "Bank / card"].includes(method) ? method : "Cash";
    const validatedAmount = supplier && validateSupplierPayment(supplier.id, amount, workspace.purchases, workspace.entries);
    if (!supplier || validatedAmount === null || validatedAmount === undefined) {
      notify(procurementCopy[workspace.language].supplierPaymentAmountError);
      return;
    }
    setSupplierPaymentSaving(true);
    try {
      const entry: Entry = {
        id: makeId("ACC"),
        title: `${workspace.language === "bn" ? "সরবরাহকারীকে দেওয়া পেমেন্ট" : "Supplier payment"} — ${supplier.name}`,
        supplierId: supplier.id,
        paymentMethod,
        type: "Supplier payment",
        amount: validatedAmount,
        status: "Pending",
        createdAt: new Date().toISOString(),
      };
      const result = await persistTransaction({ ...workspace, entries: [entry, ...workspace.entries] });
      if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
      setSupplierPaymentId("");
      notifySave(result, procurementCopy[workspace.language].supplierPaymentSaved);
    } catch {
      notify(workspace.language === "bn" ? "পেমেন্ট রেকর্ড সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "Supplier payment record was not saved. Please try again.");
    } finally {
      setSupplierPaymentSaving(false);
    }
  }
  async function submitPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (purchaseSaving) return;
    const form = new FormData(event.currentTarget);
    const supplierId = String(form.get("supplierId") || "");
    const productId = String(form.get("productId") || "");
    const quantity = Number(form.get("quantity"));
    const unitCost = Number(form.get("unitCost"));
    const supplier = workspace.suppliers.find((item) => item.id === supplierId);
    const product = workspace.products.find((item) => item.id === productId);
    const calculation = product && tracksStock(product) ? calculatePurchaseReceipt(product.stock, quantity, unitCost) : null;
    if (!supplier || !product || !calculation) {
      notify(workspace.language === "bn" ? "সরবরাহকারী, স্টক ট্র্যাক করা পণ্য, পরিমাণ ও ক্রয়মূল্য যাচাই করুন।" : "Check the supplier, stock-tracked product, quantity and unit cost.");
      return;
    }
    const copy = procurementCopy[workspace.language];
    const confirmMessage = workspace.language === "bn"
      ? `${product.name} · ${quantity}টি · মোট ${money(calculation.total, workspace.language)}। স্টক ও বর্তমান ক্রয়মূল্য আপডেট হবে; কোনো পেমেন্ট হবে না। নিশ্চিত করবেন?`
      : `${product.name} · ${quantity} units · total ${money(calculation.total, workspace.language)}. Stock and current cost will update; no payment will be recorded. Confirm?`;
    if (!window.confirm(confirmMessage)) return;

    setPurchaseSaving(true);
    try {
      const id = makeId("PUR");
      const receipt: PurchaseReceipt = {
        id,
        supplierId: supplier.id,
        supplierName: supplier.name,
        productId: product.id,
        productName: product.name,
        quantity,
        unitCost: calculation.unitCost,
        total: calculation.total,
        createdAt: new Date().toISOString(),
      };
      const result = await persistTransaction({
        ...workspace,
        products: workspace.products.map((item) => item.id === product.id ? { ...item, stock: calculation.stockAfter, cost: calculation.unitCost } : item),
        purchases: [receipt, ...workspace.purchases],
        stockMovements: [makeStockMovement(product, "Purchase received", quantity, id), ...workspace.stockMovements],
      });
      if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
      setPurchaseModalOpen(false);
      notifySave(result, copy.purchaseSaved);
    } catch {
      notify(workspace.language === "bn" ? "ক্রয় রেকর্ড সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "Purchase receipt was not saved. Please try again.");
    } finally {
      setPurchaseSaving(false);
    }
  }
  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    if (mutationLocks.current.has(WORKSPACE_TRANSACTION_LOCK)) { notify(workspace.language === "bn" ? "আরেকটি পরিবর্তন সংরক্ষণ হচ্ছে। একটু অপেক্ষা করুন।" : "Another change is being saved. Please wait."); return; }
    const customerId = String(form.get("customerId") || ""), productId = String(form.get("productId") || ""), qty = Number(form.get("quantity"));
    const customer = workspace.customers.find((item) => item.id === customerId), product = workspace.products.find((item) => item.id === productId);
    if (!customer || !product || !Number.isInteger(qty) || qty <= 0 || (tracksStock(product) && qty > product.stock)) { notify(workspace.language === "bn" ? "কাস্টমার, পণ্য ও মজুতের পরিমাণ যাচাই করুন।" : "Check the customer, product and available stock."); return; }
    if (!window.confirm(workspace.language === "bn" ? "এই অর্ডার নিশ্চিত করে স্টক সংরক্ষণ করবেন?" : "Confirm this order and reserve its stock?")) return;
    const order: Order = { id: makeId("ORD"), customer: customer.name, customerId, lines: [{ productId, name: product.name, qty, price: product.price, cost: product.cost, trackStock: tracksStock(product) }], total: product.price * qty, status: "New", payment: "To collect", paymentStatus: "Unpaid", paidAmount: 0, createdAt: new Date().toISOString() };
    const movement = tracksStock(product) ? [makeStockMovement(product, "Order reserved", -qty, order.id), ...workspace.stockMovements] : workspace.stockMovements;
    const result = await persistTransaction({ ...workspace, orders: [order, ...workspace.orders], products: workspace.products.map((item) => item.id === productId && tracksStock(item) ? { ...item, stock: item.stock - qty } : item), stockMovements: movement });
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setModal(""); notifySave(result, workspace.language === "bn" ? "অর্ডার তৈরি হয়েছে, স্টক সংরক্ষিত" : "Order created and stock reserved");
  }
  async function submitEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget), amount = Number(form.get("amount")), title = String(form.get("title") || "").trim();
    if (!title || amount <= 0) return;
    const type = String(form.get("type")) as Entry["type"]; const customerId = String(form.get("customerId") || "");
    const entry: Entry = { id: makeId("ACC"), title, customerId: customerId || undefined, type, amount, status: "Pending", createdAt: new Date().toISOString() };
    const result = await persistTransaction({ ...workspace, entries: [entry, ...workspace.entries] });
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setModal(""); notifySave(result, t.entrySaved);
  }
  function addToCart(product: Product) {
    const inCart = cart.find((item) => item.productId === product.id)?.qty ?? 0;
    if (tracksStock(product) && inCart >= product.stock) { notify(workspace.language === "bn" ? "স্টকের চেয়ে বেশি বিক্রি করা যাবে না।" : "Sale quantity cannot exceed available stock."); return; }
    const exists = cart.some((item) => item.productId === product.id);
    setCart(exists ? cart.map((item) => item.productId === product.id ? { ...item, qty: item.qty + 1 } : item) : [...cart, { productId: product.id, name: product.name, qty: 1, price: product.price, cost: product.cost, trackStock: tracksStock(product) }]);
  }
  function changeQty(productId: string, amount: number) {
    setCart((current) => current.map((item) => {
      if (item.productId !== productId) return item;
      const product = workspace.products.find((record) => record.id === productId);
      return { ...item, qty: Math.max(0, item.trackStock === false ? item.qty + amount : Math.min((product?.stock ?? 0), item.qty + amount)) };
    }).filter((item) => item.qty > 0));
  }
  async function completeSale() {
    if (!cart.length || saleSaving) return;
    if (mutationLocks.current.has(WORKSPACE_TRANSACTION_LOCK)) {
      notify(workspace.language === "bn" ? "আরেকটি পরিবর্তন সংরক্ষণ হচ্ছে। একটু অপেক্ষা করুন।" : "Another change is being saved. Please wait.");
      return;
    }
    mutationLocks.current.add(WORKSPACE_TRANSACTION_LOCK);
    setSaleSaving(true);
    try {
      const customer = workspace.customers.find((entry) => entry.id === saleCustomer);
      const order: Order = { id: makeId("SALE"), customer: customer?.name || (workspace.language === "bn" ? "ওয়াক-ইন কাস্টমার" : "Walk-in customer"), customerId: customer?.id, lines: cart, total: cart.reduce((sum, item) => sum + item.price * item.qty, 0), status: "Delivered", payment, paymentStatus: "Paid", paidAmount: cart.reduce((sum, item) => sum + item.price * item.qty, 0), createdAt: new Date().toISOString() };
      const updatedCustomers = customer ? workspace.customers.map((entry) => entry.id === customer.id ? { ...entry, visits: entry.visits + 1, spend: entry.spend + order.total } : entry) : workspace.customers;
      const saleEntry: Entry = { id: makeId("ACC"), title: "POS sale " + order.id, type: "Income", amount: order.total, status: "Approved", orderId: order.id, createdAt: order.createdAt };
      const stockTrackedLines = cart.filter((item) => item.trackStock !== false);
      const stockMovements = stockTrackedLines.map((item) => makeStockMovement(item, "Sale", -item.qty, order.id));
      const saveResult = await persist({ ...workspace, orders: [order, ...workspace.orders], entries: [saleEntry, ...workspace.entries], customers: updatedCustomers, products: workspace.products.map((product) => { const line = cart.find((item) => item.productId === product.id); return line && line.trackStock !== false ? { ...product, stock: product.stock - line.qty } : product; }), stockMovements: [...stockMovements, ...workspace.stockMovements] });
      if (!saveResult.localSaved && !saveResult.cloudSynced) {
        throw new Error("The sale could not be saved locally or to the cloud.");
      }
      setCart([]); setSaleCustomer(""); setSaleConfirmOpen(false); setSection("orders");
      notify(saveResult.cloudSynced
        ? t.saleSaved
        : workspace.language === "bn"
          ? "বিক্রি এই ডিভাইসে সংরক্ষিত হয়েছে; ক্লাউড সিঙ্ক অপেক্ষমাণ।"
          : "Sale saved on this device; cloud sync is pending.");
    } catch {
      notify(workspace.language === "bn" ? "বিক্রি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" : "Sale could not be saved. Please try again.");
    } finally {
      setSaleSaving(false);
      mutationLocks.current.delete(WORKSPACE_TRANSACTION_LOCK);
    }
  }
  async function decideEntry(id: string, status: "Approved" | "Dismissed") {
    const entry = pending.find((item) => item.id === id);
    const lockKey = WORKSPACE_TRANSACTION_LOCK;
    if (!entry || mutationLocks.current.has(lockKey)) return;
    mutationLocks.current.add(lockKey);
    setApprovingEntries((current) => new Set(current).add(id));
    try {
      const approvalConfirm = entry.settlementFor === "order"
        ? (workspace.language === "bn" ? "এই পেমেন্ট রেকর্ড অনুমোদন করে অর্ডারের বাকি কমাবেন? কোনো টাকা পাঠানো হবে না।" : "Approve this payment record and reduce the order due? No money will be transferred.")
        : entry.type === "Supplier payment"
          ? (workspace.language === "bn" ? "এই পেমেন্ট আগে পাঠানো হয়েছে নিশ্চিত করুন। অনুমোদন শুধু JITU-র বাকি কমাবে; কোনো টাকা পাঠাবে না।" : "Confirm this supplier payment was already sent. Approval updates the JITU balance only; it does not transfer money.")
          : entry.type === "Supplier balance"
            ? (workspace.language === "bn" ? "এই সরবরাহকারীর শুরুর বাকি যাচাই করে অনুমোদন করবেন? এতে কোনো পেমেন্ট হবে না।" : "Approve this verified opening supplier balance? This does not make a payment.")
        : t.approvalNote;
      if (!window.confirm(approvalConfirm)) return;

      let customers = workspace.customers;
      let orders = workspace.orders;
      if (status === "Approved" && entry.settlementFor === "order") {
        const order = workspace.orders.find((item) => item.id === entry.orderId);
        if (!order || order.status !== "Delivered" || orderPaymentStatus(order) === "Paid") {
          notify(workspace.language === "bn" ? "এই অর্ডারের পেমেন্ট আর অনুমোদন করা যাবে না।" : "This order payment can no longer be approved.");
          return;
        }
        const nextPaid = orderPaidAmount(order) + entry.amount;
        if (!Number.isFinite(entry.amount) || entry.amount <= 0 || nextPaid > order.total + 0.005) {
          notify(workspace.language === "bn" ? "পেমেন্টের পরিমাণ যাচাই করুন।" : "Check the payment amount before approval.");
          return;
        }
        customers = entry.customerId
          ? workspace.customers.map((customer) => customer.id === entry.customerId ? { ...customer, due: Math.max(0, customer.due - entry.amount) } : customer)
          : workspace.customers;
        orders = workspace.orders.map((item) => item.id === order.id ? {
          ...item,
          paidAmount: Math.min(nextPaid, item.total),
          paymentStatus: nextPaid >= item.total - 0.005 ? "Paid" : "Partial",
          payment: entry.paymentMethod || item.payment,
        } : item);
      } else if (status === "Approved" && entry.type === "Due" && entry.customerId) {
        customers = workspace.customers.map((customer) => customer.id === entry.customerId ? { ...customer, due: customer.due + entry.amount } : customer);
      } else if (status === "Approved" && entry.type === "Supplier payment") {
        const supplierExists = workspace.suppliers.some((supplier) => supplier.id === entry.supplierId);
        const currentBalance = entry.supplierId ? calculateSupplierBalance(entry.supplierId, workspace.purchases, workspace.entries) : 0;
        if (!supplierExists || !Number.isFinite(entry.amount) || entry.amount <= 0 || entry.amount > currentBalance + 0.005) {
          notify(workspace.language === "bn" ? "বর্তমান সরবরাহকারীর বাকি এই পেমেন্ট অনুমোদনের জন্য যথেষ্ট নয়।" : "The current recorded supplier balance is too low to approve this payment.");
          return;
        }
      } else if (status === "Approved" && entry.type === "Supplier balance") {
        const supplierExists = workspace.suppliers.some((supplier) => supplier.id === entry.supplierId);
        if (!supplierExists || !Number.isFinite(entry.amount) || entry.amount <= 0) {
          notify(workspace.language === "bn" ? "সরবরাহকারীর শুরুর বাকি যাচাই করুন।" : "Check the supplier and opening balance before approval.");
          return;
        }
      }
      const result = await persist({ ...workspace, customers, orders, entries: workspace.entries.map((item) => item.id === id ? { ...item, status } : item) });
      if (!result.localSaved && !result.cloudSynced) throw new Error("Approval was not saved.");
    } catch {
      notify(workspace.language === "bn" ? "রেকর্ড সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "The record was not saved. Please try again.");
    } finally {
      mutationLocks.current.delete(lockKey);
      setApprovingEntries((current) => { const next = new Set(current); next.delete(id); return next; });
    }
  }
  async function updateOrder(orderId: string, status: Order["status"]) {
    const lockKey = WORKSPACE_TRANSACTION_LOCK;
    if (mutationLocks.current.has(lockKey)) return;
    const current = workspace.orders.find((order) => order.id === orderId);
    if (!current || current.status === "Delivered" || current.status === "Cancelled") return;
    mutationLocks.current.add(lockKey);
    try {
      const paymentState = orderPaymentStatus(current);
      const paidAmount = orderPaidAmount(current);
      const outstanding = Math.max(0, current.total - paidAmount);
      const confirmation = status === "Delivered" && outstanding > 0
        ? (workspace.language === "bn" ? `ডেলিভারি নিশ্চিত করলে ${money(outstanding, workspace.language)} কাস্টমারের বাকি হিসেবে রেকর্ড হবে। কোনো পেমেন্ট ধরা হবে না।` : `Confirming delivery records ${money(outstanding, workspace.language)} as customer due. No payment will be recorded.`)
        : t.confirmStatus;
      if (!window.confirm(confirmation)) return;
      const products = status === "Cancelled" ? workspace.products.map((product) => ({ ...product, stock: product.stock + current.lines.filter((line) => line.productId === product.id && line.trackStock !== false).reduce((sum, line) => sum + line.qty, 0) })) : workspace.products;
      const stockMovements = status === "Cancelled"
        ? [...current.lines.filter((line) => line.trackStock !== false).map((line) => makeStockMovement(line, "Order cancelled", line.qty, current.id)), ...workspace.stockMovements]
        : workspace.stockMovements;
      const customer = status === "Delivered" && current.customerId ? workspace.customers.find((item) => item.id === current.customerId) : undefined;
      const customers = customer ? workspace.customers.map((item) => item.id === customer.id ? { ...item, visits: item.visits + 1, spend: item.spend + current.total, due: item.due + outstanding } : item) : workspace.customers;
      const deliveredEntry: Entry | null = status === "Delivered" ? {
        id: makeId("ACC"),
        title: (outstanding > 0 ? "Order due " : "Order paid ") + current.id,
        type: outstanding > 0 ? "Due" : "Income",
        amount: outstanding > 0 ? outstanding : current.total,
        status: "Approved",
        customerId: current.customerId,
        orderId: current.id,
        createdAt: new Date().toISOString(),
      } : null;
      const entries = deliveredEntry ? [deliveredEntry, ...workspace.entries] : workspace.entries;
      const orders = workspace.orders.map((order) => order.id === orderId ? {
        ...order,
        status,
        paymentStatus: status === "Delivered" ? (outstanding > 0 ? (paidAmount > 0 ? "Partial" : "Unpaid") : "Paid") : paymentState,
        paidAmount,
      } : order);
      const result = await persist({ ...workspace, products, customers, entries, orders, stockMovements });
      if (!result.localSaved && !result.cloudSynced) throw new Error("Order update was not saved.");
    } catch {
      notify(workspace.language === "bn" ? "অর্ডার আপডেট সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "Order update was not saved. Please try again.");
    } finally {
      mutationLocks.current.delete(lockKey);
    }
  }

  async function recordOrderPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const order = workspace.orders.find((item) => item.id === paymentOrderId);
    if (!order || order.status !== "Delivered" || orderPaymentStatus(order) === "Paid") {
      setPaymentOrderId("");
      return;
    }
    if (workspace.entries.some((entry) => entry.orderId === order.id && entry.settlementFor === "order" && entry.status === "Pending")) {
      notify(workspace.language === "bn" ? "এই অর্ডারের পেমেন্ট ইতিমধ্যে পর্যালোচনার অপেক্ষায় আছে।" : "A payment for this order is already awaiting review.");
      setPaymentOrderId("");
      return;
    }
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    const selectedMethod = String(form.get("paymentMethod") || "Cash");
    const paymentMethod = ["Cash", "bKash", "Nagad", "Bank / card"].includes(selectedMethod) ? selectedMethod : "Cash";
    const outstanding = Math.max(0, order.total - orderPaidAmount(order));
    if (!Number.isFinite(amount) || amount <= 0 || amount > outstanding + 0.005) {
      notify(workspace.language === "bn" ? "বাকি পেমেন্টের সীমার মধ্যে সঠিক পরিমাণ দিন।" : "Enter a valid amount within the remaining balance.");
      return;
    }
    const lockKey = WORKSPACE_TRANSACTION_LOCK;
    if (mutationLocks.current.has(lockKey)) return;
    mutationLocks.current.add(lockKey);
    setPaymentSaving(true);
    try {
      const entry: Entry = {
        id: makeId("PAY"),
        title: (workspace.language === "bn" ? "পেমেন্ট পর্যালোচনা · " : "Payment review · ") + order.id,
        customerId: order.customerId,
        orderId: order.id,
        settlementFor: "order",
        paymentMethod,
        type: "Income",
        amount,
        status: "Pending",
        createdAt: new Date().toISOString(),
      };
      const result = await persist({ ...workspace, entries: [entry, ...workspace.entries] });
      if (!result.localSaved && !result.cloudSynced) throw new Error("Could not save the payment record.");
      setPaymentOrderId("");
      notify(workspace.language === "bn" ? "পেমেন্ট রেকর্ড অনুমোদনের অপেক্ষায় আছে।" : "Payment record submitted for approval.");
    } catch {
      notify(workspace.language === "bn" ? "পেমেন্ট রেকর্ড সংরক্ষণ হয়নি। আবার চেষ্টা করুন।" : "Payment record was not saved. Please try again.");
    } finally {
      setPaymentSaving(false);
      mutationLocks.current.delete(lockKey);
    }
  }
  function removeProduct(productId: string) {
    const product = workspace.products.find((item) => item.id === productId);
    if (!product) return;
    const hasHistory = workspace.orders.some((order) => order.lines.some((line) => line.productId === productId)) || workspace.stockMovements.some((movement) => movement.productId === productId) || workspace.purchases.some((purchase) => purchase.productId === productId);
    if (hasHistory) {
      notify(workspace.language === "bn"
        ? "এই পণ্যের বিক্রি, ক্রয় বা স্টক ইতিহাস আছে। হিসাব ঠিক রাখতে এটি মুছে ফেলা যাবে না।"
        : "This product has sales, purchase or stock history and cannot be deleted without affecting records.");
      return;
    }
    setDeleteProductId(productId);
  }
  async function confirmDeleteProduct() {
    if (!deleteProductId || deleteSaving) return;
    const product = workspace.products.find((item) => item.id === deleteProductId);
    if (!product) { setDeleteProductId(""); return; }
    const hasHistory = workspace.orders.some((order) => order.lines.some((line) => line.productId === deleteProductId)) || workspace.stockMovements.some((movement) => movement.productId === deleteProductId) || workspace.purchases.some((purchase) => purchase.productId === deleteProductId);
    if (hasHistory) {
      setDeleteProductId("");
      notify(workspace.language === "bn"
        ? "এই পণ্যের বিক্রি, ক্রয় বা স্টক ইতিহাস আছে। হিসাব ঠিক রাখতে এটি মুছে ফেলা যাবে না।"
        : "This product has sales, purchase or stock history and cannot be deleted without affecting records.");
      return;
    }
    setDeleteSaving(true);
    try {
      const saveResult = await persistTransaction({ ...workspace, products: workspace.products.filter((item) => item.id !== deleteProductId) });
      if (!saveResult.localSaved && !saveResult.cloudSynced) {
        notifySave(saveResult, "");
        return;
      }
      setCart((items) => items.filter((item) => item.productId !== deleteProductId));
      setDeleteProductId("");
      notifySave(saveResult, workspace.language === "bn" ? "পণ্য মুছে ফেলা হয়েছে" : "Product deleted");
    } catch {
      notify(workspace.language === "bn" ? "পণ্য মুছে ফেলা যায়নি। আবার চেষ্টা করুন।" : "Product could not be deleted. Please try again.");
    } finally {
      setDeleteSaving(false);
    }
  }
  async function restockProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const quantity = Number(form.get("quantity"));
    const product = workspace.products.find((item) => item.id === restockId);
    if (!product || !tracksStock(product) || !Number.isInteger(quantity) || quantity <= 0 || !window.confirm(workspace.language === "bn" ? "এই স্টক বৃদ্ধি নিশ্চিত করবেন?" : "Confirm this stock increase?")) return;
    const movement = makeStockMovement(product, "Restock", quantity);
    const result = await persistTransaction({ ...workspace, products: workspace.products.map((item) => item.id === restockId ? { ...item, stock: item.stock + quantity } : item), stockMovements: [movement, ...workspace.stockMovements] });
    if (!result.localSaved && !result.cloudSynced) { notifySave(result, ""); return; }
    setRestockId(""); notifySave(result, workspace.language === "bn" ? "স্টক আপডেট হয়েছে" : "Stock updated");
  }
  async function askBrain(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const question = brainInput.trim(); if (!question || brainLoading) return;
    setBrainMessages((items) => [...items, { role: "user", text: question }]); setBrainInput(""); setBrainLoading(true); setBrainError("");
    try {
      const response = await fetch("/api/business-brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, businessId: workspace.id }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.error || "Business Brain is unavailable.");
      setBrainMessages((items) => [...items, { role: "assistant", text: body.reply }]);
    } catch (error) { setBrainError(error instanceof Error ? error.message : "Business Brain is unavailable."); }
    finally { setBrainLoading(false); }
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const result = await persistTransaction({ ...workspace, businessName: String(form.get("business") || "").trim() || "My Business", branch: String(form.get("branch") || "").trim() || "Main branch", language: String(form.get("language")) === "bn" ? "bn" : "en" });
    notifySave(result, workspace.language === "bn" ? "সেটিংস সংরক্ষিত হয়েছে" : "Settings saved");
  }
  async function toggleLanguage() {
    const nextLanguage = workspace.language === "bn" ? "en" : "bn";
    const result = await persistTransaction({ ...workspace, language: nextLanguage });
    if (result.busy || (!result.localSaved && !result.cloudSynced) || (result.localSaved && !result.cloudSynced)) notifySave(result, "");
  }
  const sectionTitle = nav.find((item) => item.id === section)?.[workspace.language] || "Overview";
  const editingProduct = workspace.products.find((item) => item.id === editingProductId) || null;
  return <main className="retail-app" lang={workspace.language}>
    <aside className="retail-sidebar">
      <Link href="/" className="retail-brand"><span className="retail-brand-mark">J</span><span><strong>JITU AI</strong><small>{t.workspace}</small></span></Link>
      <div className="retail-business-card"><span className="retail-business-avatar">{workspace.businessName.slice(0, 1).toUpperCase()}</span><span className="retail-business-copy"><select aria-label={workspace.language === "bn" ? "ব্যবসা নির্বাচন করুন" : "Select business"} value={workspace.id} onChange={(event) => switchBusiness(event.target.value)}><option value={workspace.id}>{workspace.businessName}</option>{store.items.filter((item) => item.id !== workspace.id).map((item) => <option key={item.id} value={item.id}>{item.businessName}</option>)}</select><small>{workspace.branch}</small></span><button type="button" className="retail-add-business" aria-label={workspace.language === "bn" ? "ব্যবসা যোগ" : "Add business"} onClick={() => setModal("business")}>＋</button></div>
      <p className="retail-nav-label">{t.operations}</p>
      <div className="retail-navigation">{nav.slice(0, 5).map((item) => <button type="button" key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><span>{item.icon}</span>{item[workspace.language]}</button>)}</div>
      <p className="retail-nav-label">{t.manage}</p>
      <div className="retail-navigation">{nav.slice(5, 6).map((item) => <button type="button" key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><span>{item.icon}</span>{item[workspace.language]}</button>)}<button type="button" className={section === "approvals" ? "active" : ""} onClick={() => setSection("approvals")}><span>✓</span>{t.needsReview}{pending.length > 0 && <b>{pending.length}</b>}</button></div>
      <p className="retail-nav-label">{t.intelligence}</p>
      <div className="retail-navigation">{nav.slice(6).map((item) => <button type="button" key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><span>{item.icon}</span>{item[workspace.language]}</button>)}</div>
      <div className="retail-sidebar-bottom"><span className="retail-status-dot"/><span><strong>JITU AI</strong><small>{syncStatusLabel(store.status, workspace.language)}</small></span></div>
    </aside>
    <div className="retail-main">
      <header className="retail-topbar"><div><span>{workspace.businessName}</span><i>/</i><strong>{sectionTitle}</strong></div><div className="retail-top-actions"><span className="retail-sync-status">● {syncStatusLabel(store.status, workspace.language)}</span><Link href="/" className="retail-link-back">JITU workspace ↗</Link><button className="retail-theme-toggle" type="button" onClick={toggleTheme} aria-label={workspace.language === "bn" ? (theme === "dark" ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন") : (theme === "dark" ? "Switch to light mode" : "Switch to dark mode")} aria-pressed={theme === "dark"} title={workspace.language === "bn" ? (theme === "dark" ? "Clear Ledger light theme" : "Midnight Graphite dark theme") : (theme === "dark" ? "Clear Ledger light theme" : "Midnight Graphite dark theme")}><span key={theme} aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>{workspace.language === "bn" ? (theme === "dark" ? "লাইট" : "ডার্ক") : (theme === "dark" ? "Light" : "Dark")}</button><button className="retail-lang-toggle" type="button" onClick={() => void toggleLanguage()}>{workspace.language === "bn" ? "EN" : "বাংলা"}</button><AuthControls language={workspace.language} /></div></header>
      <div className="retail-content">
        {!ready ? <div className="retail-card retail-empty"><h1>Sign in to continue</h1><p>Log in to your JITU account to access business records.</p><Link href="/login" className="retail-button">Sign in</Link></div> : <>
        {section === "overview" && <>
          <section className="retail-welcome"><div><span className="retail-eyebrow">{t.modules}</span><h1>{workspace.language === "bn" ? `স্বাগতম, ${workspace.businessName}` : `A clear view of ${workspace.businessName}`}</h1><p>{workspace.language === "bn" ? "দোকানের বিক্রি, স্টক, অর্ডার ও হিসাব এক জায়গা থেকে পরিচালনা করুন।" : "Manage shop sales, stock, orders and accounts from one workspace."}</p><div className="retail-welcome-actions"><button type="button" className="retail-button" onClick={() => setSection("pos")}>＋ {t.startSale}</button><button type="button" className="retail-button secondary" onClick={openAddProduct}>＋ {t.addProduct}</button></div></div><div className="retail-overview-mark"><span>J</span><small>BUSINESS OS</small></div></section>
          {workspace.products.length === 0 && <div className="retail-callout"><div><strong>{t.setup}</strong><p>{t.setupDesc}</p></div><button type="button" className="retail-button" onClick={openAddProduct}>{t.addProduct} →</button></div>}
          <section className="retail-metrics"><Metric label={t.salesToday} value={money(salesToday, workspace.language)} icon="৳" detail={workspace.language === "bn" ? "আজকের রেকর্ড" : "Recorded today"} /><Metric label={t.orders} value={String(openOrders)} icon="↗" detail={workspace.language === "bn" ? "ডেলিভারি বাকি" : "Awaiting fulfilment"} /><Metric label={t.due} value={money(totalDue, workspace.language)} icon="◷" detail={`${workspace.customers.length} ${workspace.language === "bn" ? "কাস্টমার" : "customers"}`} /><Metric label={t.lowStock} value={String(lowStock.length)} icon="▤" detail={workspace.language === "bn" ? "পুনরায় অর্ডার করুন" : "Reorder recommended"} /></section>
          <section className="retail-grid-two"><div className="retail-card"><div className="retail-card-heading"><div><span className="retail-eyebrow">{t.weekly}</span><h2>{t.recentOrders}</h2></div><button type="button" className="retail-text-button" onClick={() => setSection("orders")}>{workspace.language === "bn" ? "সব দেখুন" : "View all"} ↗</button></div>{workspace.orders.slice(0, 4).length ? <div className="retail-list">{workspace.orders.slice(0, 4).map((order) => <div key={order.id} className="retail-list-row"><span className="retail-row-icon">↗</span><span className="retail-row-copy"><strong>{order.customer}</strong><small>{order.id} · {new Date(order.createdAt).toLocaleDateString(workspace.language === "bn" ? "bn-BD" : "en-BD")}</small></span><strong>{money(order.total, workspace.language)}</strong><Status status={order.status} language={workspace.language} /></div>)}</div> : <Empty message={t.noOrders} />}</div><div className="retail-card"><div className="retail-card-heading"><div><span className="retail-eyebrow">{t.needsReview}</span><h2>{t.needsReview}</h2></div><span className="retail-count">{pending.length}</span></div>{pending.length ? <div className="retail-list">{pending.slice(0, 3).map((entry) => <div key={entry.id} className="retail-list-row"><span className="retail-row-icon amber">৳</span><span className="retail-row-copy"><strong>{entry.title}</strong><small>{entryTypeLabel(entry.type, workspace.language)} · {t.status}: {statusLabel(entry.status, workspace.language)}</small></span><strong>{money(entry.amount, workspace.language)}</strong><button type="button" className="retail-text-button" onClick={() => setSection("approvals")}>{workspace.language === "bn" ? "দেখুন" : "Review"}</button></div>)}</div> : <Empty message={t.noReview} />}</div></section>
          <section className="retail-card"><div className="retail-card-heading"><div><span className="retail-eyebrow">{t.products}</span><h2>{t.lowStock}</h2></div><button type="button" className="retail-text-button" onClick={() => setSection("inventory")}>{t.products} ↗</button></div>{lowStock.length ? <DataTable headers={[t.name, t.sku, t.stock, t.status]} rows={lowStock.slice(0, 5).map((product) => [product.name, product.sku || "—", String(product.stock), <Status key={product.id} status={product.stock === 0 ? "Out of stock" : "Low stock"} language={workspace.language} />])} /> : <Empty message={workspace.products.length ? (workspace.language === "bn" ? "স্টকের মাত্রা স্বাভাবিক" : "All stock levels are healthy") : t.empty} />}</section>
        </>}
        {section === "pos" && <section className="retail-page-section"><PageHeading eyebrow="JITU RETAIL" title={nav[1][workspace.language]} description={workspace.language === "bn" ? "পণ্য যোগ করুন, মোট যাচাই করুন এবং নিজে নিশ্চিত করে বিক্রি রেকর্ড করুন।" : "Add items, review the total and confirm to record a sale."} /><div className="retail-pos-layout"><div className="retail-card"><div className="retail-card-heading"><div><h2>{t.products}</h2></div><input className="retail-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} /></div>{filteredProducts.length ? <div className="retail-product-grid">{filteredProducts.map((product) => <button type="button" key={product.id} className="retail-product-card" disabled={tracksStock(product) && product.stock <= 0} onClick={() => addToCart(product)}><span className="retail-product-symbol">▣</span><strong>{product.name}</strong><small>{productKindLabel(product.kind, workspace.language)} · {categoryLabel(product.category, workspace.language)} · {t.stock}: {availableStockLabel(product, workspace.language)}</small><b>{money(product.price, workspace.language)}</b></button>)}</div> : <Empty message={t.empty} action={<button type="button" className="retail-text-button" onClick={openAddProduct}>{t.addProduct} +</button>} />}</div><div className="retail-card retail-cart"><div className="retail-card-heading"><div><span className="retail-eyebrow">{t.cart}</span><h2>{cart.length} {t.products.toLowerCase()}</h2></div><span className="retail-count">{cart.reduce((sum, item) => sum + item.qty, 0)}</span></div>{cart.length ? <div className="retail-list">{cart.map((item) => <div key={item.productId} className="retail-cart-row"><span className="retail-row-copy"><strong>{item.name}</strong><small>{money(item.price, workspace.language)} × {item.qty}</small></span><div className="retail-quantity"><button type="button" onClick={() => changeQty(item.productId, -1)}>−</button><span>{item.qty}</span><button type="button" onClick={() => changeQty(item.productId, 1)}>＋</button></div></div>)}</div> : <Empty message={workspace.language === "bn" ? "বিক্রিতে পণ্য যোগ করুন" : "Add a product to the sale"} />}<label className="retail-field">{t.customer}<select value={saleCustomer} onChange={(event) => setSaleCustomer(event.target.value)}><option value="">{workspace.language === "bn" ? "ওয়াক-ইন কাস্টমার" : "Walk-in customer"}</option>{workspace.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label className="retail-field">{t.payment}<select value={payment} onChange={(event) => setPayment(event.target.value)}><option>Cash</option><option>bKash</option><option>Nagad</option><option>Bank / card</option></select></label><div className="retail-total-row"><span>{t.subtotal}</span><strong>{money(cart.reduce((sum, item) => sum + item.price * item.qty, 0), workspace.language)}</strong></div><div className="retail-total-row grand"><span>{t.total}</span><strong>{money(cart.reduce((sum, item) => sum + item.price * item.qty, 0), workspace.language)}</strong></div><button type="button" className="retail-button full" disabled={!cart.length} onClick={() => setSaleConfirmOpen(true)}>{t.checkout}</button><small className="retail-muted-note">{t.approvalNote}</small></div></div></section>}
        {section === "inventory" && <section className="retail-page-section">
          <PageHeading eyebrow={workspace.language === "bn" ? "পণ্য ও সরবরাহ" : "STOCK & PROCUREMENT"} title={nav[2][workspace.language]}
            description={workspace.language === "bn" ? "পণ্য, মজুত, সরবরাহকারী এবং পণ্য গ্রহণের রেকর্ড পরিচালনা করুন।" : "Manage products, stock, suppliers and received purchase records."}
            action={inventoryTab === "products"
              ? <button type="button" className="retail-button" onClick={openAddProduct}>＋ {t.addProduct}</button>
              : inventoryTab === "purchases"
                ? !workspace.suppliers.length
                  ? <button type="button" className="retail-button" onClick={() => setSupplierModalOpen(true)}>＋ {procurementCopy[workspace.language].addSupplier}</button>
                  : !workspace.products.some((product) => tracksStock(product))
                    ? <button type="button" className="retail-button" onClick={openAddProduct}>＋ {t.addProduct}</button>
                    : <button type="button" className="retail-button" onClick={() => setPurchaseModalOpen(true)}>＋ {procurementCopy[workspace.language].receivePurchase}</button>
                : <button type="button" className="retail-button" onClick={() => setSupplierModalOpen(true)}>＋ {procurementCopy[workspace.language].addSupplier}</button>} />
          <div className="retail-card-heading" role="tablist" aria-label={workspace.language === "bn" ? "ইনভেন্টরি বিভাগ" : "Inventory sections"}>
            {(["products", "purchases", "suppliers"] as const).map((tab) => {
              const label = tab === "products" ? t.products : procurementCopy[workspace.language][tab];
              return <button key={tab} type="button" role="tab" aria-selected={inventoryTab === tab} className={`retail-button small ${inventoryTab === tab ? "" : "secondary"}`} onClick={() => setInventoryTab(tab)}>{label}</button>;
            })}
          </div>
          {inventoryTab === "products" && <>
            <div className="retail-card">
              <div className="retail-table-toolbar"><span>{workspace.products.length} {t.products.toLowerCase()}</span><input className="retail-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} /></div>
              {filteredProducts.length ? <DataTable headers={[t.name, t.sku, productCopy[workspace.language].type, t.category, t.price, t.cost, t.stock, t.status, workspace.language === "bn" ? "স্টক যোগ" : "Receive stock", workspace.language === "bn" ? "অ্যাকশন" : "Actions"]} rows={filteredProducts.map((product) => [product.name, product.sku || "—", productKindLabel(product.kind, workspace.language), categoryLabel(product.category, workspace.language), money(product.price, workspace.language), money(product.cost, workspace.language), availableStockLabel(product, workspace.language), tracksStock(product) ? <Status key={product.id} status={product.stock === 0 ? "Out of stock" : product.stock <= product.reorder ? "Low stock" : "Healthy"} language={workspace.language} /> : productCopy[workspace.language].unlimited, tracksStock(product) ? <button key={`${product.id}-restock`} type="button" className="retail-text-button" onClick={() => setRestockId(product.id)}>＋ {workspace.language === "bn" ? "যোগ" : "Restock"}</button> : "—", <><button key={`${product.id}-edit`} type="button" className="retail-text-button" onClick={() => openEditProduct(product)}>{workspace.language === "bn" ? "সম্পাদনা" : "Edit"}</button><button key={`${product.id}-delete`} type="button" className="retail-text-button" onClick={() => removeProduct(product.id)}>{workspace.language === "bn" ? "মুছুন" : "Delete"}</button></>])} /> : <Empty message={t.empty} action={<button type="button" className="retail-text-button" onClick={openAddProduct}>{t.addProduct} +</button>} />}
            </div>
            <div className="retail-card">
              <div className="retail-card-heading"><div><span className="retail-eyebrow">{workspace.language === "bn" ? "ইনভেন্টরি" : "INVENTORY"}</span><h2>{workspace.language === "bn" ? "স্টক চলাচলের ইতিহাস" : "Stock movement history"}</h2></div><span className="retail-count">{workspace.stockMovements.length}</span></div>
              <p className="retail-muted-note">{workspace.language === "bn" ? "এই লগ চালু হওয়ার পরের পরিবর্তনগুলো দেখায়; আগের স্টক ইতিহাস অনুমান করে যোগ করা হয়নি।" : "This log starts with this update; earlier stock movements have not been reconstructed."}</p>
              {workspace.stockMovements.length ? <DataTable
                headers={[workspace.language === "bn" ? "তারিখ" : "Date", t.name, workspace.language === "bn" ? "কারণ" : "Movement", workspace.language === "bn" ? "পরিবর্তন" : "Change", t.order]}
                rows={[...workspace.stockMovements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50).map((movement) => [
                  new Date(movement.createdAt).toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD"),
                  movement.productName,
                  stockMovementName(movement.kind, workspace.language),
                  <strong key={movement.id} className={movement.quantity > 0 ? "retail-stock-increase" : "retail-stock-decrease"}>{movement.quantity > 0 ? "+" : ""}{movement.quantity.toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD")}</strong>,
                  movement.reference || "—",
                ])} /> : <Empty message={workspace.language === "bn" ? "এখনও কোনো স্টক পরিবর্তন রেকর্ড হয়নি" : "No stock changes have been recorded yet."} />}
            </div>
          </>}
          {inventoryTab === "purchases" && <div className="retail-card">
            <div className="retail-card-heading"><div><span className="retail-eyebrow">{procurementCopy[workspace.language].purchases}</span><h2>{workspace.language === "bn" ? "পণ্য গ্রহণের ইতিহাস" : "Received stock history"}</h2></div><span className="retail-count">{workspace.purchases.length}</span></div>
            <p className="retail-muted-note">{procurementCopy[workspace.language].receiptNote}</p>
            {workspace.purchases.length ? <DataTable headers={[procurementCopy[workspace.language].receivedAt, procurementCopy[workspace.language].suppliers, t.products, procurementCopy[workspace.language].quantityReceived, procurementCopy[workspace.language].unitCost, procurementCopy[workspace.language].receiptTotal, t.order]} rows={[...workspace.purchases].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((purchase) => [new Date(purchase.createdAt).toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD"), purchase.supplierName, purchase.productName, purchase.quantity.toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD"), money(purchase.unitCost, workspace.language), money(purchase.total, workspace.language), purchase.id])} /> : <Empty message={procurementCopy[workspace.language].noPurchases} action={!workspace.suppliers.length ? <button type="button" className="retail-text-button" onClick={() => setSupplierModalOpen(true)}>{procurementCopy[workspace.language].addSupplier} +</button> : !workspace.products.some((product) => tracksStock(product)) ? <button type="button" className="retail-text-button" onClick={openAddProduct}>{t.addProduct} +</button> : <button type="button" className="retail-text-button" onClick={() => setPurchaseModalOpen(true)}>{procurementCopy[workspace.language].receivePurchase} +</button>} />}
          </div>}
          {inventoryTab === "suppliers" && <div className="retail-card">
            <div className="retail-card-heading"><div><span className="retail-eyebrow">{procurementCopy[workspace.language].suppliers}</span><h2>{workspace.language === "bn" ? "সরবরাহকারীর তালিকা" : "Supplier directory"}</h2></div><span className="retail-count">{workspace.suppliers.length}</span></div>
            <p className="retail-muted-note">{procurementCopy[workspace.language].supplierBalanceNote}</p>
            <div className="retail-metrics compact"><Metric label={procurementCopy[workspace.language].balanceDue} value={money(supplierPayables, workspace.language)} icon="৳" detail={workspace.language === "bn" ? "অনুমোদিত রেকর্ড অনুসারে" : "From approved JITU records"} /></div>
            {workspace.suppliers.length ? <DataTable headers={[procurementCopy[workspace.language].supplierName, t.phone, procurementCopy[workspace.language].purchases, procurementCopy[workspace.language].receiptTotal, procurementCopy[workspace.language].payable, procurementCopy[workspace.language].recordPayment]} rows={workspace.suppliers.map((supplier) => {
              const purchases = workspace.purchases.filter((purchase) => purchase.supplierId === supplier.id);
              const total = purchases.reduce((sum, purchase) => sum + purchase.total, 0);
              const balance = calculateSupplierBalance(supplier.id, workspace.purchases, workspace.entries);
              const available = calculateAvailableSupplierPayment(supplier.id, workspace.purchases, workspace.entries);
              return [supplier.name, supplier.phone || "—", purchases.length.toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD"), money(total, workspace.language), money(balance, workspace.language), <button key={supplier.id} type="button" className="retail-text-button" disabled={available <= 0} onClick={() => setSupplierPaymentId(supplier.id)}>{available > 0 ? procurementCopy[workspace.language].recordPayment : procurementCopy[workspace.language].noBalance}</button>];
            })} /> : <Empty message={procurementCopy[workspace.language].noSuppliers} action={<button type="button" className="retail-text-button" onClick={() => setSupplierModalOpen(true)}>{procurementCopy[workspace.language].addSupplier} +</button>} />}
          </div>}
        </section>}
        {section === "orders" && <section className="retail-page-section">
          <PageHeading eyebrow={workspace.language === "bn" ? "অর্ডার ব্যবস্থাপনা" : "FULFILMENT"} title={t.recentOrders}
            description={workspace.language === "bn" ? "POS বিক্রি ও ডেলিভারি অর্ডার পরিচালনা করুন।" : "Record delivery orders and manage fulfilment."}
            action={<button className="retail-button" onClick={() => setModal("order")}>＋ {workspace.language === "bn" ? "নতুন অর্ডার" : "New order"}</button>} />
          <div className="retail-card">
            <div className="retail-table-toolbar"><span>{workspace.orders.length} {t.orders.toLowerCase()}</span>
              <select className="retail-filter" value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)}>
                {["All", "New", "Processing", "Ready", "Delivered", "Cancelled"].map((status) => <option key={status} value={status}>{status === "All" ? (workspace.language === "bn" ? "সব" : status) : statusLabel(status, workspace.language)}</option>)}
              </select>
            </div>
            {filteredOrders.length ? <DataTable
              headers={[t.order, t.customer, t.products, t.amount, t.payment, t.status, t.orderStatus]}
              rows={filteredOrders.map((order) => {
                const state = orderPaymentStatus(order);
                const stateLabel = workspace.language === "bn"
                  ? state === "Paid" ? "পরিশোধিত" : state === "Partial" ? "আংশিক" : "বাকি"
                  : state === "Paid" ? "Paid" : state === "Partial" ? "Partial" : "Unpaid";
                const paymentPending = workspace.entries.some((entry) => entry.orderId === order.id && entry.settlementFor === "order" && entry.status === "Pending");
                return [
                  order.id,
                  order.customer,
                  order.lines.map((line) => `${line.name} ×${line.qty}`).join(", "),
                  money(order.total, workspace.language),
                  <span key={`${order.id}-payment`}>{order.payment} · <Status status={stateLabel} language={workspace.language} /></span>,
                  <Status key={`${order.id}-s`} status={order.status} language={workspace.language} />,
                  order.status === "Delivered" && state !== "Paid"
                    ? <button key={`${order.id}-payment-action`} type="button" className="retail-button secondary small" disabled={paymentPending} onClick={() => setPaymentOrderId(order.id)}>
                        {paymentPending ? (workspace.language === "bn" ? "পর্যালোচনায়" : "In review") : (workspace.language === "bn" ? "পেমেন্ট রেকর্ড" : "Record payment")}
                      </button>
                    : <select key={`${order.id}-select`} className="retail-filter" value={order.status} disabled={order.status === "Delivered" || order.status === "Cancelled"} onChange={(event) => updateOrder(order.id, event.target.value as Order["status"])}>
                        {["New", "Processing", "Ready", "Delivered", "Cancelled"].map((status) => <option key={status} value={status}>{statusLabel(status, workspace.language)}</option>)}
                      </select>,
                ];
              })}
            /> : <Empty message={t.noOrders} />}
          </div>
        </section>}
        {section === "customers" && <section className="retail-page-section"><PageHeading eyebrow={workspace.language === "bn" ? "সম্পর্ক" : "RELATIONSHIPS"} title={nav[4][workspace.language]} description={workspace.language === "bn" ? "কাস্টমার ও তাদের কেনাকাটার সারাংশ।" : "A simple customer book with purchase summaries."} action={<button className="retail-button" onClick={() => setModal("customer")}>＋ {t.addCustomer}</button>} /><div className="retail-card"><div className="retail-table-toolbar"><span>{workspace.customers.length} {nav[4][workspace.language].toLowerCase()}</span><input className="retail-search" value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder={workspace.language === "bn" ? "নাম বা ফোন খুঁজুন…" : "Search name or phone…"} /></div>{filteredCustomers.length ? <DataTable headers={[t.name, t.phone, t.visits, t.spend, t.dueAmount]} rows={filteredCustomers.map((customer) => [customer.name, customer.phone || "—", String(customer.visits), money(customer.spend, workspace.language), money(customer.due, workspace.language)])} /> : <Empty message={t.empty} action={<button type="button" className="retail-text-button" onClick={() => setModal("customer")}>{t.addCustomer} +</button>} />}<p className="retail-muted-note">{t.phoneHint}</p></div></section>}
        {section === "accounts" && <section className="retail-page-section"><PageHeading eyebrow={workspace.language === "bn" ? "হিসাবরক্ষণ" : "BOOKKEEPING"} title={nav[5][workspace.language]} description={workspace.language === "bn" ? "রেকর্ডকৃত বিক্রি, আয় ও খরচের সারাংশ।" : "A simple view of recorded sales, income and expenses."} action={<button className="retail-button" onClick={() => setModal("entry")}>＋ {t.recordExpense}</button>} /><div className="retail-metrics compact"><Metric label={t.gross} value={money(totalSales, workspace.language)} icon="৳" detail={workspace.language === "bn" ? "রেকর্ডকৃত অর্ডার" : "Recorded orders"} /><Metric label={t.margin} value={money(margin, workspace.language)} icon="↗" detail={workspace.language === "bn" ? "পণ্যের ক্রয়মূল্য জানা থাকলে" : "Where product costs are known"} /><Metric label={t.due} value={money(totalDue, workspace.language)} icon="◷" detail={workspace.language === "bn" ? `${new Intl.NumberFormat("bn-BD").format(workspace.customers.length)} জন কাস্টমার` : `${workspace.customers.length} customers`} /><Metric label={procurementCopy[workspace.language].balanceDue} value={money(supplierPayables, workspace.language)} icon="৳" detail={workspace.language === "bn" ? "অনুমোদিত রেকর্ড অনুসারে" : "Approved workspace records"} /></div><div className="retail-card"><div className="retail-card-heading"><div><span className="retail-eyebrow">{t.weekly}</span><h2>{nav[5][workspace.language]}</h2></div></div>{workspace.entries.length ? <DataTable headers={[t.title, t.type, t.amount, t.status, t.order]} rows={workspace.entries.map((entry) => [entry.title, entryTypeLabel(entry.type, workspace.language), money(entry.amount, workspace.language), <Status key={entry.id} status={entry.status} language={workspace.language} />, entry.createdAt ? new Date(entry.createdAt).toLocaleDateString(workspace.language === "bn" ? "bn-BD" : "en-BD") : "—"])} /> : <Empty message={t.empty} />}<p className="retail-muted-note">{t.accountNote} {procurementCopy[workspace.language].supplierBalanceNote}</p></div></section>}
        {section === "approvals" && <section className="retail-page-section"><PageHeading eyebrow={workspace.language === "bn" ? "মানব পর্যালোচনা" : "HUMAN REVIEW"} title={t.needsReview} description={t.approvalNote} /><div className="retail-card">{pending.length ? <div className="retail-list">{pending.map((entry) => <div key={entry.id} className="retail-approval-row"><span className="retail-row-icon amber">৳</span><span className="retail-row-copy"><strong>{entry.title}</strong><small>{entryTypeLabel(entry.type, workspace.language)} · {new Date(entry.createdAt).toLocaleString(workspace.language === "bn" ? "bn-BD" : "en-BD")}</small></span><strong>{money(entry.amount, workspace.language)}</strong><button className="retail-button small" disabled={approvingEntries.has(entry.id)} onClick={() => void decideEntry(entry.id, "Approved")}>{approvingEntries.has(entry.id) ? (workspace.language === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : t.approve}</button><button className="retail-button secondary small" disabled={approvingEntries.has(entry.id)} onClick={() => void decideEntry(entry.id, "Dismissed")}>{t.dismiss}</button></div>)}</div> : <Empty message={t.noReview} />}</div></section>}
        {section === "brain" && <section className="retail-page-section"><PageHeading eyebrow="JITU AI" title={nav[6][workspace.language]} description={workspace.language === "bn" ? "আপনার সংরক্ষিত ব্যবসার সারাংশের ভিত্তিতে প্রশ্ন করুন।" : "Ask questions grounded in your saved retail workspace."} /><div className="retail-brain-layout"><div className="retail-card retail-chat-card"><div className="retail-brain-heading"><span className="retail-brain-mark">✳</span><div><strong>JITU Business Brain</strong><small>{workspace.language === "bn" ? "শুধু পাঠযোগ্য বিশ্লেষণ · কোনো কাজ নিজে থেকে করবে না" : "Read-only insights · actions always need your approval"}</small></div></div><div className="retail-chat-messages">{brainMessages.length ? brainMessages.map((message, index) => <div key={index} className={`retail-chat-bubble ${message.role}`}>{message.text}</div>) : <div className="retail-brain-empty"><span>✳</span><strong>{t.noData}</strong><small>{workspace.language === "bn" ? "যেমন: কোন পণ্যের স্টক কম? এই মাসের ক্রয় সম্পর্কেও জিজ্ঞেস করুন।" : "Try: Which products are low on stock? You can also ask about purchases this month."}</small></div>}{brainLoading && <AiThinkingIndicator label={workspace.language === "bn" ? "আপনার ব্যবসার তথ্য দেখছি" : "Reviewing your business snapshot"} />}</div>{brainError && <p className="retail-error">{brainError}</p>}<form className="retail-chat-form" onSubmit={askBrain}><input value={brainInput} onChange={(event) => setBrainInput(event.target.value)} placeholder={t.ask} maxLength={1200} /><button className="retail-button" aria-busy={brainLoading} disabled={brainLoading}>{t.send} ↑</button></form><p className="retail-muted-note">{t.approvalNote}</p></div><div className="retail-card retail-snapshot"><span className="retail-eyebrow">{workspace.language === "bn" ? "ব্যবসার সারাংশ" : "BUSINESS SNAPSHOT"}</span><h2>{workspace.businessName}</h2><div className="retail-snapshot-row"><span>{t.products}</span><strong>{workspace.products.length}</strong></div><div className="retail-snapshot-row"><span>{t.orders}</span><strong>{workspace.orders.length}</strong></div><div className="retail-snapshot-row"><span>{t.gross}</span><strong>{money(totalSales, workspace.language)}</strong></div><div className="retail-snapshot-row"><span>{t.lowStock}</span><strong>{lowStock.length}</strong></div><div className="retail-snapshot-row"><span>{t.due}</span><strong>{money(totalDue, workspace.language)}</strong></div></div></div></section>}
        {section === "plugins" && <section className="retail-page-section"><PageHeading eyebrow={workspace.language === "bn" ? "সংযোগ" : "EXTENSIONS"} title={nav[7][workspace.language]} description={t.integrations} /><div className="retail-plugin-grid">{[{ name: "Facebook", detail: "Social publishing & messages", icon: "f" }, { name: "WhatsApp Business", detail: "Customer conversations", icon: "◉" }, { name: "bKash", detail: "Mobile financial services", icon: "৳" }, { name: "Nagad", detail: "Mobile financial services", icon: "৳" }, { name: "Courier services", detail: "Delivery tracking", icon: "↗" }, { name: "Google Sheets", detail: "Export reports", icon: "▦" }].map((plugin) => <div className="retail-card retail-plugin-card" key={plugin.name}><span className="retail-plugin-icon">{plugin.icon}</span><div><strong>{plugin.name}</strong><small>{plugin.detail}</small></div><span className="retail-plugin-status">{workspace.language === "bn" ? "সেটআপ দরকার" : "Setup required"}</span></div>)}</div><Link href="/integrations" className="retail-button secondary">{workspace.language === "bn" ? "বর্তমান সংযোগ দেখুন" : "View available integrations"} ↗</Link><p className="retail-muted-note">{t.integrations}</p></section>}
        {section === "settings" && <section className="retail-page-section"><PageHeading eyebrow={workspace.language === "bn" ? "ওয়ার্কস্পেস" : "WORKSPACE"} title={nav[8][workspace.language]} description={t.privacy} /><form className="retail-card retail-settings-form" onSubmit={saveSettings}><label className="retail-field">{t.business}<input name="business" defaultValue={workspace.businessName} maxLength={100} /></label><label className="retail-field">{t.branch}<input name="branch" defaultValue={workspace.branch} maxLength={100} /></label><label className="retail-field">{t.language}<select name="language" defaultValue={workspace.language}><option value="en">English</option><option value="bn">বাংলা</option></select></label><button className="retail-button">{t.saveSettings}</button><p className="retail-muted-note">{t.sync}: {syncStatusLabel(store.status, workspace.language)}. {t.privacy}</p></form></section>}
        </>}
        <footer className="retail-footer"><span>JITU AI · {t.install}</span><span>{t.privacy}</span></footer>
      </div>
    </div>
    <div className="retail-mobile-nav">{nav.slice(0, 5).map((item) => <button key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><span>{item.icon}</span><small>{item[workspace.language]}</small></button>)}<button onClick={() => setSection("brain")}><span>✳</span><small>{nav[6][workspace.language]}</small></button></div>
    {notice && <div role="status" className="retail-toast">{notice}</div>}
    {saleConfirmOpen && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saleSaving) setSaleConfirmOpen(false); }}><div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="sale-confirm-title"><h2 id="sale-confirm-title">{workspace.language === "bn" ? "বিক্রি নিশ্চিত করুন" : "Confirm sale"}</h2><p className="retail-muted-note">{workspace.language === "bn" ? "নিশ্চিত করলে বিক্রির রেকর্ড তৈরি হবে এবং স্টক কমবে।" : "Confirming records this sale and reduces inventory stock."}</p><div className="retail-total-row grand"><span>{t.total}</span><strong>{money(cart.reduce((sum, item) => sum + item.price * item.qty, 0), workspace.language)}</strong></div><div className="retail-modal-actions"><button type="button" className="retail-button secondary" disabled={saleSaving} onClick={() => setSaleConfirmOpen(false)}>{t.cancel}</button><button type="button" className="retail-button" disabled={saleSaving || !cart.length} onClick={() => void completeSale()}>{saleSaving ? (workspace.language === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : (workspace.language === "bn" ? "বিক্রি নিশ্চিত করুন" : "Confirm sale")}</button></div></div></div>}
    {deleteProductId && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleteSaving) setDeleteProductId(""); }}><div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="delete-product-title"><h2 id="delete-product-title">{workspace.language === "bn" ? "পণ্য মুছে ফেলবেন?" : "Delete product?"}</h2><p className="retail-muted-note">{workspace.language === "bn" ? `“${workspace.products.find((item) => item.id === deleteProductId)?.name || ""}” পণ্যটি মুছে ফেলা হবে। এই কাজ ফিরিয়ে আনা যাবে না।` : `“${workspace.products.find((item) => item.id === deleteProductId)?.name || ""}” will be permanently removed. This cannot be undone.`}</p><div className="retail-modal-actions"><button type="button" className="retail-button secondary" disabled={deleteSaving} onClick={() => setDeleteProductId("")}>{t.cancel}</button><button type="button" className="retail-button" disabled={deleteSaving} onClick={() => void confirmDeleteProduct()}>{deleteSaving ? (workspace.language === "bn" ? "মুছে ফেলা হচ্ছে…" : "Deleting…") : (workspace.language === "bn" ? "হ্যাঁ, মুছে ফেলুন" : "Yes, delete")}</button></div></div></div>}
    {restockId && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRestockId(""); }}><div className="retail-modal"><button type="button" className="retail-modal-close" onClick={() => setRestockId("")}>×</button><h2>{workspace.language === "bn" ? "স্টক যোগ করুন" : "Receive stock"}</h2><p className="retail-muted-note">{workspace.products.find((item) => item.id === restockId)?.name}</p><form onSubmit={restockProduct}><label className="retail-field">{workspace.language === "bn" ? "যোগ হওয়া পরিমাণ" : "Quantity received"}<input name="quantity" type="number" min="1" step="1" required autoFocus /></label><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setRestockId("")}>{t.cancel}</button><button className="retail-button">{t.save}</button></div></form></div></div>}
    {supplierModalOpen && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSupplierModalOpen(false); }}><div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="supplier-modal-title"><button type="button" className="retail-modal-close" onClick={() => setSupplierModalOpen(false)}>×</button><h2 id="supplier-modal-title">{procurementCopy[workspace.language].addSupplier}</h2><form onSubmit={submitSupplier}><label className="retail-field">{procurementCopy[workspace.language].supplierName}<input name="name" required maxLength={120} autoFocus /></label><label className="retail-field">{t.phone}<input name="phone" type="tel" maxLength={32} /></label><label className="retail-field">{procurementCopy[workspace.language].openingBalance}<input name="openingBalance" type="number" min="0" max="100000000" step="0.01" defaultValue="0" /></label><p className="retail-muted-note">{procurementCopy[workspace.language].openingBalanceNote}</p><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setSupplierModalOpen(false)}>{t.cancel}</button><button className="retail-button">{t.save}</button></div></form></div></div>}
    {purchaseModalOpen && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !purchaseSaving) setPurchaseModalOpen(false); }}><div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="purchase-modal-title"><button type="button" className="retail-modal-close" disabled={purchaseSaving} onClick={() => setPurchaseModalOpen(false)}>×</button><h2 id="purchase-modal-title">{procurementCopy[workspace.language].receivePurchase}</h2><p className="retail-muted-note">{procurementCopy[workspace.language].receiptNote}</p><form onSubmit={submitPurchase}><label className="retail-field">{procurementCopy[workspace.language].suppliers}<select name="supplierId" required defaultValue=""><option value="" disabled>{procurementCopy[workspace.language].chooseSupplier}</option>{workspace.suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label><label className="retail-field">{t.products}<select name="productId" required defaultValue=""><option value="" disabled>{procurementCopy[workspace.language].chooseProduct}</option>{workspace.products.filter((product) => tracksStock(product)).map((product) => <option key={product.id} value={product.id}>{product.name} · {workspace.language === "bn" ? "স্টক" : "Stock"}: {availableStockLabel(product, workspace.language)}</option>)}</select></label><label className="retail-field">{procurementCopy[workspace.language].quantityReceived}<input name="quantity" type="number" min="1" step="1" required /></label><label className="retail-field">{procurementCopy[workspace.language].unitCost}<input name="unitCost" type="number" min="0" step="0.01" required /></label><div className="retail-modal-actions"><button type="button" className="retail-button secondary" disabled={purchaseSaving} onClick={() => setPurchaseModalOpen(false)}>{t.cancel}</button><button className="retail-button" disabled={purchaseSaving}>{purchaseSaving ? (workspace.language === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : t.save}</button></div></form></div></div>}
    {supplierPaymentId && (() => {
      const supplier = workspace.suppliers.find((item) => item.id === supplierPaymentId);
      if (!supplier) return null;
      const available = calculateAvailableSupplierPayment(supplier.id, workspace.purchases, workspace.entries);
      return <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !supplierPaymentSaving) setSupplierPaymentId(""); }}>
        <div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="supplier-payment-title" aria-describedby="supplier-payment-note">
          <button type="button" className="retail-modal-close" disabled={supplierPaymentSaving} onClick={() => setSupplierPaymentId("")}>×</button>
          <h2 id="supplier-payment-title">{procurementCopy[workspace.language].recordPayment}</h2>
          <p className="retail-muted-note">{supplier.name}</p>
          <div className="retail-total-row grand"><span>{procurementCopy[workspace.language].payable}</span><strong>{money(available, workspace.language)}</strong></div>
          <p id="supplier-payment-note" className="retail-muted-note">{procurementCopy[workspace.language].supplierPaymentNote}</p>
          <form onSubmit={submitSupplierPayment}>
            <label className="retail-field">{procurementCopy[workspace.language].supplierPaymentAmount}<input name="amount" type="number" min="0.01" step="0.01" max={available} defaultValue={available.toFixed(2)} required autoFocus /></label>
            <label className="retail-field">{procurementCopy[workspace.language].supplierPaymentMethod}<select name="paymentMethod" defaultValue="Cash"><option value="Cash">{t.cash}</option><option value="bKash">{t.bkash}</option><option value="Nagad">{t.nagad}</option><option value="Bank / card">{t.bank}</option></select></label>
            <div className="retail-modal-actions">
              <button type="button" className="retail-button secondary" disabled={supplierPaymentSaving} onClick={() => setSupplierPaymentId("")}>{t.cancel}</button>
              <button type="submit" className="retail-button" aria-busy={supplierPaymentSaving} disabled={supplierPaymentSaving || available <= 0}>{supplierPaymentSaving ? (workspace.language === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : (workspace.language === "bn" ? "পর্যালোচনায় জমা" : "Submit for review")}</button>
            </div>
          </form>
        </div>
      </div>;
    })()}
    {paymentOrderId && (() => {
      const order = workspace.orders.find((item) => item.id === paymentOrderId);
      if (!order) return null;
      const remaining = Math.max(0, order.total - orderPaidAmount(order));
      return <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !paymentSaving) setPaymentOrderId(""); }}>
        <div className="retail-modal" role="dialog" aria-modal="true" aria-labelledby="payment-record-title" aria-describedby="payment-record-note">
          <button type="button" className="retail-modal-close" disabled={paymentSaving} onClick={() => setPaymentOrderId("")}>×</button>
          <h2 id="payment-record-title">{workspace.language === "bn" ? "পেমেন্ট রেকর্ড করুন" : "Record a customer payment"}</h2>
          <p className="retail-muted-note">{order.id} · {order.customer}</p>
          <div className="retail-total-row grand"><span>{workspace.language === "bn" ? "বাকি" : "Remaining due"}</span><strong>{money(remaining, workspace.language)}</strong></div>
          <p id="payment-record-note" className="retail-muted-note">{workspace.language === "bn" ? "এটি আগে পাওয়া পেমেন্টের হিসাব। কোনো টাকা পাঠানো হবে না; অনুমোদনের পর বাকি কমবে।" : "This records money already received. No funds are transferred; the customer due changes only after approval."}</p>
          <form onSubmit={recordOrderPayment}>
            <label className="retail-field">{t.amount}<input name="amount" type="number" min="0.01" step="0.01" max={remaining} defaultValue={remaining.toFixed(2)} required autoFocus /></label>
            <label className="retail-field">{t.payment}<select name="paymentMethod" defaultValue="Cash"><option value="Cash">{t.cash}</option><option value="bKash">{t.bkash}</option><option value="Nagad">{t.nagad}</option><option value="Bank / card">{t.bank}</option></select></label>
            <div className="retail-modal-actions">
              <button type="button" className="retail-button secondary" disabled={paymentSaving} onClick={() => setPaymentOrderId("")}>{t.cancel}</button>
              <button type="submit" className="retail-button" aria-busy={paymentSaving} disabled={paymentSaving || remaining <= 0}>{paymentSaving ? (workspace.language === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : (workspace.language === "bn" ? "পর্যালোচনায় জমা" : "Submit for review")}</button>
            </div>
          </form>
        </div>
      </div>;
    })()}
    {modal && <div className="retail-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(""); }}><div className="retail-modal"><button type="button" className="retail-modal-close" onClick={() => setModal("")}>×</button><h2>{modal === "order" ? (workspace.language === "bn" ? "নতুন ডেলিভারি অর্ডার" : "New delivery order") : modal === "business" ? (workspace.language === "bn" ? "নতুন ব্যবসা" : "Add a business") : modal === "product" ? (editingProduct ? (workspace.language === "bn" ? "পণ্য সম্পাদনা" : "Edit product") : t.addProduct) : modal === "customer" ? t.addCustomer : t.recordExpense}</h2>{modal === "order" && <form onSubmit={submitOrder}><label className="retail-field">{t.customer}<select name="customerId" required><option value="">{workspace.language === "bn" ? "কাস্টমার নির্বাচন করুন" : "Select customer"}</option>{workspace.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label className="retail-field">{t.products}<select name="productId" required>{workspace.products.filter((product) => !tracksStock(product) || product.stock > 0).map((product) => <option key={product.id} value={product.id}>{product.name} · {money(product.price, workspace.language)} · {t.stock} {availableStockLabel(product, workspace.language)}</option>)}</select></label><label className="retail-field">{workspace.language === "bn" ? "পরিমাণ" : "Quantity"}<input name="quantity" type="number" min="1" defaultValue="1" required /></label><p className="retail-muted-note">{workspace.language === "bn" ? "অর্ডার নিশ্চিত করলে পণ্যটি স্টক থেকে সংরক্ষিত হবে। ডেলিভারি বা বাতিল আলাদাভাবে নিশ্চিত করতে হবে।" : "Confirming the order reserves stock. Delivery or cancellation requires a separate confirmation."}</p><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setModal("")}>{t.cancel}</button><button className="retail-button">{workspace.language === "bn" ? "অর্ডার তৈরি করুন" : "Create order"}</button></div></form>}{modal === "business" && <form onSubmit={submitBusiness}><label className="retail-field">{workspace.language === "bn" ? "ব্যবসার নাম" : "Business name"}<input name="business" required maxLength={100} /></label><label className="retail-field">{workspace.language === "bn" ? "প্রধান শাখা" : "Main branch"}<input name="branch" maxLength={100} /></label><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setModal("")}>{t.cancel}</button><button className="retail-button">{workspace.language === "bn" ? "ব্যবসা তৈরি করুন" : "Create business"}</button></div></form>}{modal === "product" && <form onSubmit={submitProduct}><label className="retail-field">{t.name}<input name="name" defaultValue={editingProduct?.name || ""} required maxLength={120} /></label><label className="retail-field">{t.sku}<input name="sku" defaultValue={editingProduct?.sku || ""} maxLength={60} /></label><label className="retail-field">{t.category}<input name="category" defaultValue={editingProduct?.category || "General"} maxLength={60} /></label><label className="retail-field">{productCopy[workspace.language].type}<select name="kind" value={productKind} onChange={(event) => { const kind = event.target.value === "digital" ? "digital" : "physical"; setProductKind(kind); setTrackProductStock(kind === "physical"); }}><option value="physical">{productCopy[workspace.language].physical}</option><option value="digital">{productCopy[workspace.language].digital}</option></select></label>{productKind === "digital" && <label className="retail-field retail-product-stock-toggle"><span>{productCopy[workspace.language].trackStock}</span><input name="trackStock" type="checkbox" checked={trackProductStock} onChange={(event) => setTrackProductStock(event.target.checked)} /></label>}{editingProduct ? (trackProductStock ? <p className="retail-muted-note">{productCopy[workspace.language].stockManagedInInventory} {t.stock}: {availableStockLabel(editingProduct, workspace.language)}</p> : <p className="retail-muted-note">{productCopy[workspace.language].noStockTracking}</p>) : trackProductStock ? <div className="retail-form-two"><label className="retail-field">{t.stock}<input name="stock" type="number" min="0" step="1" defaultValue="0" /></label><label className="retail-field">{t.reorder}<input name="reorder" type="number" min="0" step="1" defaultValue="3" /></label></div> : <p className="retail-muted-note">{productCopy[workspace.language].noStockTracking}</p>}<div className="retail-form-two"><label className="retail-field">{t.price}<input name="price" type="number" min="1" step="0.01" defaultValue={editingProduct?.price ?? ""} required /></label><label className="retail-field">{t.cost}<input name="cost" type="number" min="0" step="0.01" defaultValue={editingProduct?.cost ?? 0} /></label></div><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setModal("")}>{t.cancel}</button><button className="retail-button">{t.save}</button></div></form>}{modal === "customer" && <form onSubmit={submitCustomer}><label className="retail-field">{t.name}<input name="name" required maxLength={120} /></label><label className="retail-field">{t.phone}<input name="phone" type="tel" maxLength={32} /></label><p className="retail-muted-note">{t.phoneHint}</p><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setModal("")}>{t.cancel}</button><button className="retail-button">{t.save}</button></div></form>}{modal === "entry" && <form onSubmit={submitEntry}><label className="retail-field">{t.title}<input name="title" required maxLength={160} /></label><label className="retail-field">{t.type}<select name="type"><option value="Expense">{t.expense}</option><option value="Income">{t.income}</option><option value="Due">{t.dueType}</option></select></label><label className="retail-field">{t.customer}<select name="customerId"><option value="">{workspace.language === "bn" ? "সাধারণ / নির্দিষ্ট নয়" : "General / unassigned"}</option>{workspace.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label className="retail-field">{t.amount}<input name="amount" type="number" min="1" step="0.01" required /></label><p className="retail-muted-note">{t.accountNote}</p><div className="retail-modal-actions"><button type="button" className="retail-button secondary" onClick={() => setModal("")}>{t.cancel}</button><button className="retail-button">{t.submit}</button></div></form>}</div></div>}
  </main>;
}

function Metric({ label, value, icon, detail }: { label: string; value: string; icon: string; detail: string }) { return <div className="retail-metric"><span className="retail-metric-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong><span>{detail}</span></div></div>; }
function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) { return <div className="retail-page-heading"><div><span className="retail-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>; }
function Empty({ message, action }: { message: string; action?: ReactNode }) { return <div className="retail-empty-state"><span>—</span><p>{message}</p>{action}</div>; }
function Status({ status, language = "en" }: { status: string; language?: "en" | "bn" }) { const tone = status === "Delivered" || status === "Approved" || status === "Healthy" || status === "Paid" ? "green" : status === "Cancelled" || status === "Dismissed" || status === "Out of stock" ? "red" : "amber"; return <span className={`retail-status ${tone}`}>{statusLabel(status, language)}</span>; }
function DataTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) { return <div className="retail-table-wrap"><table className="retail-table"><thead><tr>{headers.map((header, index) => <th key={index}>{header}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>; }
