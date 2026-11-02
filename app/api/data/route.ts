import { rateLimit } from "../../../lib/limit";
import { supabaseConfigured, supabaseFetch } from "../../../lib/supabase";
const KINDS=["ledger","orders","shop","products"];
const ID_RE=/^[A-Za-z0-9_-]{1,64}$/; const MAX_JSON=20000; const WINDOW=10*60*1000;
function fail(message:string,status=400){return Response.json({error:message},{status});}
async function userId(request:Request){
 const raw=request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith("jitu_auth_session="))?.slice("jitu_auth_session=".length);
 if(!raw)return null;
 try{const s=JSON.parse(decodeURIComponent(raw));if(!s.access_token)return null;
 const base=(process.env.SUPABASE_URL||"").replace(/\\/+$/,"");
 const r=await fetch(base+"/auth/v1/user",{headers:{apikey:process.env.SUPABASE_SECRET_KEY||"",Authorization:"Bearer "+s.access_token},cache:"no-store"});
 if(!r.ok)return null;const u=await r.json();return typeof u.id==="string"?u.id:null;
 }catch{return null;}
}
export async function GET(request:Request){
 if(!rateLimit(request,"data-read",120,WINDOW))return fail("Too many requests",429);
 if(!supabaseConfigured())return fail("Cloud storage is not set up",503);
 const uid=await userId(request);if(!uid)return fail("Please log in first.",401);
 const kind=new URL(request.url).searchParams.get("kind")??"";if(!KINDS.includes(kind))return fail("Invalid kind");
 const res=await supabaseFetch("records?user_id=eq."+uid+"&kind=eq."+kind+"&select=id,data,updated_at&order=updated_at.desc&limit=2000");
 if(!res.ok){console.error("Cloud read error:",res.status,await res.text());return fail("Cloud storage error",502);}
 return Response.json({items:await res.json()});
}
export async function PUT(request:Request){
 if(!rateLimit(request,"data-write",300,WINDOW))return fail("Too many requests",429);
 if(!supabaseConfigured())return fail("Cloud storage is not set up",503);
 const uid=await userId(request);if(!uid)return fail("Please log in first.",401);
 let kind="",id="";let data:unknown=null;
 try{const b=await request.json();kind=typeof b.kind==="string"?b.kind:"";id=typeof b.id==="string"?b.id:"";data=b.data;}catch{return fail("Invalid request");}
 if(!KINDS.includes(kind)||!ID_RE.test(id))return fail("Invalid request");
 if(data===null||typeof data!=="object")return fail("Invalid data");
 if(JSON.stringify(data).length>MAX_JSON)return fail("Data is too large");
 const res=await supabaseFetch("records?on_conflict=user_id,kind,id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify([{user_id:uid,kind,id,data,updated_at:new Date().toISOString()}])});
 if(!res.ok){console.error("Cloud write error:",res.status,await res.text());return fail("Cloud storage error",502);}
 return Response.json({ok:true});
}
export async function DELETE(request:Request){
 if(!rateLimit(request,"data-write",300,WINDOW))return fail("Too many requests",429);
 if(!supabaseConfigured())return fail("Cloud storage is not set up",503);
 const uid=await userId(request);if(!uid)return fail("Please log in first.",401);
 const p=new URL(request.url).searchParams;const kind=p.get("kind")??"",id=p.get("id")??"";
 if(!KINDS.includes(kind)||!ID_RE.test(id))return fail("Invalid request");
 const res=await supabaseFetch("records?user_id=eq."+uid+"&kind=eq."+kind+"&id=eq."+id,{method:"DELETE",headers:{Prefer:"return=minimal"}});
 if(!res.ok){console.error("Cloud delete error:",res.status,await res.text());return fail("Cloud storage error",502);}
 return Response.json({ok:true});
}
