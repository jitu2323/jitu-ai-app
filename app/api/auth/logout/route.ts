import { NextResponse } from "next/server";
import { readAuthSession, revokeCurrentSession } from "../../../../lib/auth-logout";

const AUTH_COOKIE = "jitu_auth_session";

export async function POST(request: Request) {
  await revokeCurrentSession(readAuthSession(request.headers.get("cookie")));

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
