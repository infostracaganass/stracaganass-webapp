import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin";
import { z } from "zod";
import {DEFAULT_SOURCE_IDS} from "@/lib/stracai-sources";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const allowed=async()=>Boolean(process.env.ADMIN_COOKIE_SECRET)&&await isAdminAuthenticated();
const schema=z.object({enabled:z.boolean(),web_enabled:z.boolean(),welcome:z.string().trim().min(1).max(300),knowledge:z.string().max(4000),daily_limit:z.number().int().min(1).max(100),visitor_limit:z.number().int().min(1).max(10),ai_model:z.enum(["gemma","apertus"]).optional(),stracapedia_enabled:z.boolean().optional(),external_enabled:z.boolean().optional(),external_show_links:z.boolean().optional(),external_source_ids:z.array(z.string().refine(v=>DEFAULT_SOURCE_IDS.some(id=>id===v))).max(DEFAULT_SOURCE_IDS.length).optional()});
export async function GET(){
 if(!await allowed())return reply({message:"Non autorizzato."},401);
 const day=new Date().toISOString().slice(0,10);
 const [cfg,usage]=await Promise.all([db.from("stracai_settings").select("*").eq("id",1).single(),db.from("stracai_usage").select("attempts").eq("day",day)]);
 if(cfg.error||usage.error){
   const details=[{table:"stracai_settings",error:cfg.error},{table:"stracai_usage",error:usage.error}].filter(x=>x.error).map(x=>{
     const code=String(x.error?.code||"UNKNOWN").replace(/[^A-Za-z0-9_-]/g,"").slice(0,32);
     const hint=code==="42501"?"permessi insufficienti":code==="PGRST205"||code==="42P01"?"tabella non trovata":code==="PGRST116"?"riga di configurazione assente o non univoca":code==="PGRST106"?"schema non esposto": "errore database o API";
     return x.table+": "+code+" ("+hint+")";
   });
   return reply({message:"Diagnostica StracAI — "+details.join("; ")},503);
 }
 return reply({settings:cfg.data,apertusAvailable:process.env.STRACAI_APERTUS_FREE_CONFIRMED==="true"&&process.env.STRACAI_FREE_CONFIRMED==="true",used:usage.data.reduce((n,r)=>n+Number(r.attempts),0),configured:Boolean(process.env.CLOUDFLARE_ACCOUNT_ID&&process.env.CLOUDFLARE_API_TOKEN&&process.env.STRACAI_FREE_CONFIRMED==="true")});
}
export async function PATCH(req:NextRequest){
 if(!await allowed()||req.headers.get("origin")!==req.nextUrl.origin)return reply({message:"Non autorizzato."},403);
 const raw=await req.text();if(raw.length>24000)return reply({message:"Testo troppo lungo."},413);
 let p;try{p=schema.safeParse(JSON.parse(raw));}catch{return reply({message:"Dati non validi."},400);}
 if(!p.success)return reply({message:"Impostazioni non valide."},400);
 if(p.data.enabled&&(!process.env.CLOUDFLARE_ACCOUNT_ID||!process.env.CLOUDFLARE_API_TOKEN||process.env.STRACAI_FREE_CONFIRMED!=="true"))return reply({message:"Configurazione gratuita non confermata sul server."},409);
 if(p.data.ai_model==="apertus"&&(process.env.STRACAI_APERTUS_FREE_CONFIRMED!=="true"||process.env.STRACAI_FREE_CONFIRMED!=="true"))return reply({message:"Accesso gratuito Apertus non confermato."},409);
 const {error}=await db.from("stracai_settings").update(p.data).eq("id",1);
 if(error)return reply({message:"Salvataggio non riuscito."},503);
 return reply({ok:true});
}