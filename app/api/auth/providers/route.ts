import { NextResponse } from "next/server";
import { getAuthProviderFlags } from "../../../../lib/auth-providers";

export async function GET() {
  const providers = await getAuthProviderFlags();
  if (!providers) {
    return NextResponse.json(
      { error: "Could not check sign-in provider setup." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json({ providers }, { headers: { "Cache-Control": "no-store" } });
}
