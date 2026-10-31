import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/chat", label: "Chat" },
  { href: "/post", label: "Post Generator" },
  { href: "/reply", label: "Reply Drafter" },
  { href: "/write", label: "Fix & Translate" },
  { href: "/camera", label: "Camera" },
  { href: "/scanner", label: "Scanner" },
  { href: "/phone", label: "Phone Check" },
  { href: "/ledger", label: "Ledger" },
  { href: "/orders", label: "Orders" },
  { href: "/shop", label: "My Shop" },
];

export default function Nav() {
  return (
    <nav className="flex flex-wrap justify-center gap-4 border-b border-gray-200 p-3 text-sm">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="font-medium text-blue-600 hover:underline"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}