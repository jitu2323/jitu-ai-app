import Link from "next/link";
import AuthControls from "./auth-controls";

const links = [
  { href: "/", label: "JITU AI" },
  { href: "/chat", label: "AI Chat" },
  { href: "/post", label: "Post Studio" },
  { href: "/reply", label: "Reply AI" },
  { href: "/integrations", label: "Facebook Page" },
  { href: "/moderator", label: "Page Inbox" },
  { href: "/write", label: "Writing Lab" },
  { href: "/camera", label: "AI Vision" },
  { href: "/scanner", label: "Scanner" },
  { href: "/phone", label: "Phone Check" },
  { href: "/ledger", label: "Ledger" },
  { href: "/orders", label: "Orders" },
  { href: "/shop", label: "My Business" },
];

export default function Nav() {
  return (
    <nav aria-label="Main navigation">
      {links.map((l, index) => (
        <Link key={l.href} href={l.href} className={index === 0 ? "nav-brand" : ""}>
          {index === 0 && <span className="nav-brand-mark" aria-hidden="true">J</span>}
          {l.label}
        </Link>
      ))}
      <AuthControls />
    </nav>
  );
}
