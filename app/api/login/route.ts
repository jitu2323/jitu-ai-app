import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  gateEnabled,
  passwordMatches,
  tokenFor,
} from "../../../lib/access";

const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 8;

export async function POST(request: Request) {
  if (!gateEnabled()) {
    return NextResponse.json({ ok: true });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const now = Date.now();
  let rec = attempts.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) {
    rec = { count: 0, first: now };
  }
  if (rec.count >= MAX_TRIES) {
    return NextResponse.json({ error: "Too many tries" }, { status: 429 });
  }

  let password = "";
  try {
    const body = await request.json();
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!password || !passwordMatches(password)) {
    rec.count += 1;
    attempts.set(ip, rec);
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }

  attempts.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, tokenFor(process.env.SITE_PASSWORD as string), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}