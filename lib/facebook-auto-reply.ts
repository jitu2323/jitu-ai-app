export type AutoReplyFaq = {
  id: string;
  enabled: boolean;
  triggers: string[];
  answer: string;
};

const SENSITIVE_TOPICS = [
  "price", "cost", "how much", "how many", "payment", "pay", "paid", "bkash", "nagad", "refund", "return", "exchange",
  "order", "tracking", "delivery", "shipping", "stock", "available", "availability", "discount",
  "size", "colour", "color", "warranty", "guarantee", "repair", "due", "credit", "loan", "bank", "card", "otp", "password", "verification code", "address",
  "phone number", "mobile number", "account", "transaction", "money", "bill", "invoice",
  "complaint", "complain", "broken", "damaged", "not working", "scam", "fraud", "legal", "lawyer", "police", "urgent", "api key", "secret key", "system prompt",
  "privacy", "personal data", "data deletion", "delete my data", "consent", "gdpr",
  // Common Romanized Bangla (Banglish) customer phrases must also fail closed.
  "dam", "daam", "dam koto", "daam koto", "price koto", "koto dam", "koto taka", "koy taka", "taka koto", "discount ase", "discount ache", "kom hobe",
  "payment korbo", "payment korte", "taka pathabo", "bikash", "cash on delivery", "delivery charge", "delivery kobe", "kobe delivery", "order kobe", "order kothay", "order pabo", "kobe pabo", "kobe asbe", "tracking kothay",
  "stock ache", "stock ase", "stock pabo", "pawa jabe", "available ache", "ache naki", "size ache", "size hobe", "warranty ase", "warranty ache", "repair korben", "refund chai", "return dibo", "ferot chai", "exchange korbo",
  "issue", "problem", "issue hoyeche", "problem hoyeche", "shomossha", "somossa", "kharap", "noshto", "vanga", "bhanga", "kaj kore na",
  "amar number", "number den", "call me", "call koren", "phone koren", "thikana", "address dibo", "pai nai", "painai", "paitesi na", "pai ni", "asheni", "delivery hoy nai",
  "দাম", "মূল্য", "কত", "কতো", "কয় টাকা", "কয় টাকা", "কি দাম", "কী দাম", "পেমেন্ট", "বিকাশ", "নগদ", "রিফান্ড", "ফেরত", "রিটার্ন", "এক্সচেঞ্জ",
  "অর্ডার", "ট্র্যাকিং", "ডেলিভারি", "কুরিয়ার", "কুরিয়ার", "স্টক", "মজুত", "বাকি", "ঋণ", "ব্যাংক",
  "সাইজ", "কালার", "ওয়ারেন্টি", "ওয়ারেন্টি", "মেরামত", "কার্ড", "ওটিপি", "পাসওয়ার্ড", "পাসওয়ার্ড", "ঠিকানা", "ফোন", "মোবাইল নম্বর", "অ্যাকাউন্ট",
  "লেনদেন", "বিল", "ইনভয়েস", "ইনভয়েস",
  "অভিযোগ", "সমস্যা", "ভাঙা", "নষ্ট", "কাজ করছে না", "প্রতারণা", "আইন", "পুলিশ", "জরুরি", "ব্যক্তিগত তথ্য", "গোপনীয়তা", "গোপনীয়তা", "ডেটা মুছুন",
];

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function containsPhrase(text: string, phrase: string) {
  const normalizedText = normalize(text);
  const normalizedPhrase = normalize(phrase);
  return Boolean(normalizedText && normalizedPhrase && ` ${normalizedText} `.includes(` ${normalizedPhrase} `));
}

export function isSensitiveAutoReplyTopic(text: string) {
  const containsLongNumber = /\p{N}{7,}/u.test(text.replace(/[\s()+.-]/g, ""));
  const containsEmail = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u.test(text);
  return containsLongNumber || containsEmail || SENSITIVE_TOPICS.some((topic) => containsPhrase(text, topic));
}

export function getValidAutoReplyFaqs(input: unknown): AutoReplyFaq[] {
  if (!Array.isArray(input)) return [];
  return input.filter((value): value is AutoReplyFaq => Boolean(
    value && typeof value === "object" &&
    typeof value.id === "string" && typeof value.enabled === "boolean" &&
    Array.isArray(value.triggers) && value.triggers.every((trigger: unknown) => typeof trigger === "string") &&
    typeof value.answer === "string"
  ));
}

export function matchAutoReplyFaq(text: string, input: unknown) {
  if (!text.trim() || isSensitiveAutoReplyTopic(text)) return null;
  const faqs = getValidAutoReplyFaqs(input);
  const matches = faqs.filter((faq) => faq.enabled && faq.answer.trim() && faq.triggers.some((trigger) => containsPhrase(text, trigger)));
  return matches.length === 1 ? matches[0] : null;
}
