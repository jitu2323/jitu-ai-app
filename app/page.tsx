import Link from "next/link";

const TOOLS = [
  { href: "/chat", title: "AI Chat", text: "Ask anything. Talk with your voice." },
  { href: "/post", title: "Post Generator", text: "Facebook post drafts in seconds." },
  { href: "/reply", title: "Reply Drafter", text: "Polite replies for your customers." },
  { href: "/write", title: "Fix & Translate", text: "Fix mistakes, Banglish to Bangla." },
  { href: "/camera", title: "Camera", text: "Show a photo, get a description." },
  { href: "/ledger", title: "Ledger", text: "Credit, payments and expenses." },
  { href: "/orders", title: "Orders", text: "All your customer orders in one list." },
  { href: "/shop", title: "My Shop", text: "Save your shop details once." },
];

const SOON = ["Facebook page", "Customer chat box", "Image maker"];

const STARS = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  top: (i * 53) % 100,
  size: 1 + (i % 3),
  delay: (i % 7) * 0.7,
}));

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center gap-10 px-4 py-12 text-center">
      <style>{`
        .stars { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
        .star {
          position: absolute; border-radius: 50%;
          background: #fde68a;
          animation: twinkle 4s ease-in-out infinite;
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.9; }
        }
        .hero { position: relative; width: 260px; height: 260px; margin: 1rem auto 2rem; }
        .orb {
          position: absolute; left: 50%; top: 50%;
          width: 150px; height: 150px; margin: -75px 0 0 -75px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fff7e0 0%, #fbbf24 28%, #f59e0b 52%, #b45309 78%, #2a1503 100%);
          box-shadow: 0 0 60px rgba(245, 158, 11, 0.55), 0 0 140px rgba(245, 158, 11, 0.25);
          animation: float 6s ease-in-out infinite;
        }
        .ring {
          position: absolute; inset: 0;
          border: 1px solid rgba(251, 191, 36, 0.3);
          border-radius: 50%;
          animation: orbit 16s linear infinite;
        }
        .ring::after {
          content: ""; position: absolute; top: -5px; left: 50%; margin-left: -5px;
          width: 10px; height: 10px; border-radius: 50%;
          background: #fde68a; box-shadow: 0 0 14px #fbbf24;
        }
        .ring-2 {
          inset: -30px;
          border-color: rgba(251, 146, 60, 0.25);
          animation: orbit3d 22s linear infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(-6px); }
          50% { transform: translateY(8px); }
        }
        @keyframes orbit {
          to { transform: rotate(360deg); }
        }
        @keyframes orbit3d {
          from { transform: rotateX(72deg) rotateZ(0deg); }
          to   { transform: rotateX(72deg) rotateZ(-360deg); }
        }
        .card {
          display: block; text-align: left;
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 18px; padding: 1.25rem;
          transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .card:hover {
          transform: translateY(-4px);
          border-color: var(--accent);
          box-shadow: 0 10px 30px rgba(245, 158, 11, 0.12);
        }
        .card h2 { font-size: 1.1rem; font-weight: 700; color: var(--accent-2); }
        .ghost {
          display: inline-block; padding: 0.75rem 1.5rem;
          border: 1px solid var(--border); border-radius: 14px;
          color: var(--text); background: var(--surface);
          transition: border-color 0.15s ease;
        }
        .ghost:hover { border-color: var(--accent); }
        .chip {
          display: inline-block; padding: 0.25rem 0.8rem;
          border: 1px dashed var(--border); border-radius: 999px;
          font-size: 0.8rem; color: var(--muted);
        }
        @media (prefers-reduced-motion: reduce) {
          .star, .orb, .ring { animation: none; }
        }
      `}</style>

      <div className="stars" aria-hidden="true">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="star"
            style={{
              left: s.left + "%",
              top: s.top + "%",
              width: s.size,
              height: s.size,
              animationDelay: s.delay + "s",
            }}
          />
        ))}
      </div>

      <div className="hero" aria-hidden="true">
        <div className="ring" />
        <div className="ring ring-2" />
        <div className="orb" />
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-5xl font-bold">JITU AI</h1>
        <p className="text-lg text-gray-400">
          A light for your business. Chat, write, reply and more.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/chat" className="bg-blue-600 inline-block px-6 py-3">
          Start chatting
        </Link>
        <Link href="/post" className="ghost">
          Make a post
        </Link>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="card">
            <h2>{t.title}</h2>
            <p className="text-sm text-gray-400">{t.text}</p>
          </Link>
        ))}
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className="text-xs text-gray-400">Coming soon</p>
        <div className="flex flex-wrap justify-center gap-2">
          {SOON.map((s) => (
            <span key={s} className="chip">
              {s}
            </span>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-400">
        AI replies are drafts. Please check them before you use them.
      </p>
    </main>
  );
}