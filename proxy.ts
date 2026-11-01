import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_NAME, gateEnabled, isAuthorized } from "./lib/access";

const PUBLIC_PATHS = [
  "/login",
  "/api/login",
  "/privacy",
  "/terms",
  "/data-deletion",
  "/manifest.webmanifest",
  "/sw.js",
  "/icon-192.png",
  "/icon-512.png",
  "/api/facebook/callback",
  "/api/facebook/webhook",
];

export function proxy(request: NextRequest) {
  // Never expose a production deployment without its access secret.
  // In development, allow local work without requiring a password.
  if (!gateEnabled()) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();

    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "JITU AI is not configured for secure access. Set SITE_PASSWORD." },
        { status: 503 }
      );
    }

    return new NextResponse(
      "JITU AI is temporarily unavailable because secure access has not been configured. Please contact the site owner.",
      {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }
    );
  }

  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  if (isAuthorized(request.cookies.get(COOKIE_NAME)?.value)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
