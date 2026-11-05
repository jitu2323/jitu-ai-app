import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "../../../../lib/facebook";
export async function GET(request: NextRequest) {
  try {
    const token = decrypt(request.cookies.get("jitu_fb_user_token")?.value || "");
    const response = await fetch("https://graph.facebook.com/v26.0/me/accounts?fields=id,name,tasks&limit=100&access_token=" + encodeURIComponent(token));
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.data)) return NextResponse.json({ error: "Could not retrieve Pages from Facebook. Please reconnect." }, { status: 502 });
    return NextResponse.json({ pages: data.data.map((page: {id:string;name:string;tasks?:string[]}) => ({ id: page.id, name: page.name, tasks: page.tasks || [] })) });
  } catch { return NextResponse.json({ pages: [] }); }
}
