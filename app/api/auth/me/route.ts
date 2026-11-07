import { NextResponse } from "next/server";
import { getUserSession } from "../../../../lib/user-auth";

export async function GET() {
  const session = await getUserSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      id: session.user.id,
      email: session.user.email ?? null,
    },
  }, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
