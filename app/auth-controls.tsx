"use client";
import { useRouter } from "next/navigation";
export default function AuthControls(){const router=useRouter();async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.replace("/login");}return <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800">Log out</button>}
