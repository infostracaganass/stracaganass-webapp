import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(240),
  destination: z.enum(["home","agenda","news"]),
  audience: z.enum(["test","all"]),
  subscriptionId: z.string().uuid().optional(),
  requestId: z.string().uuid(),
  confirmed: z.literal(true)
});
export async function POST(request: Request) {
  if (!process.env.ADMIN_COOKIE_SECRET || !(await isAdminAuthenticated())) return NextResponse.json({message:"Sessione amministratore non valida o configurazione di sicurezza mancante."},{status:401});
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({message:"Origine non autorizzata."},{status:403});
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({message:"Dati notifica non validi."},{status:400});
  const p=parsed.data;
  if(p.audience==="test" && !p.subscriptionId) return NextResponse.json({message:"Dispositivo di prova non registrato."},{status:400});
  const appId=process.env.ONESIGNAL_APP_ID, key=process.env.ONESIGNAL_REST_API_KEY;
  if(!appId || !key) return NextResponse.json({message:"Configurazione OneSignal mancante."},{status:503});
  try {
    const response=await fetch("https://api.onesignal.com/notifications?c=push",{
      method:"POST", headers:{"Content-Type":"application/json",Authorization:"Key "+key},
      body:JSON.stringify({app_id:appId,target_channel:"push",...(p.audience==="test"?{include_subscription_ids:[p.subscriptionId]}:{included_segments:["Subscribed Users"]}),headings:{it:p.title,en:p.title},contents:{it:p.message,en:p.message},url:"https://app.stracaganass.com/?screen="+p.destination,idempotency_key:p.requestId}),
      signal:AbortSignal.timeout(7000)
    });
    const data=await response.json().catch(()=>null);
    if(!response.ok || !data?.id || data.errors) return NextResponse.json({message:"OneSignal non ha confermato l’invio. Verifica il pannello OneSignal prima di riprovare."},{status:502});
    return NextResponse.json({ok:true,id:data.id});
  } catch {return NextResponse.json({message:"Esito non confermato. Verifica OneSignal prima di riprovare."},{status:502});}
}
