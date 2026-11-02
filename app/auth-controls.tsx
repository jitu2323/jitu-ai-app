"use client";
export default function AuthControls(){async function logout(){await fetch("/api/auth/logout",{method:"POST"});window.location.href="/login";}return <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800">Log out</button>}
