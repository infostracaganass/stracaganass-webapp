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
  sendAfter: z.string().datetime().optional(),
  confirmed: z.literal(true)
});
export async function POST(request: Request) {
  if (!process.env.ADMIN_COOKIE_SECRET || !(await isAdminAuthenticated())) return NextResponse.json({message:"Sessione amministratore non valida o configurazione di sicurezza mancante."},{status:401});
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({message:"Origine non autorizzata."},{status:403});
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({message:"Dati notifica non validi."},{status:400});
  const p=parsed.data;
  if(p.sendAfter && (p.audience !== "all" || Date.parse(p.sendAfter) < Date.now()+60000 || Date.parse(p.sendAfter) > Date.now()+30*86400000)) return NextResponse.json({message:"Programmazione consentita da 1 minuto a 30 giorni, solo per invii collettivi."},{status:400});
  if(p.audience==="test" && !p.subscriptionId) return NextResponse.json({message:"Dispositivo di prova non registrato."},{status:400});
  const appId=process.env.ONESIGNAL_APP_ID, key=process.env.ONESIGNAL_REST_API_KEY;
  if(!appId || !key) return NextResponse.json({message:"Configurazione OneSignal mancante."},{status:503});
  if (appId !== "dbcc4574-fe7f-4dc2-ac5a-0d3babdfa9b3") return NextResponse.json({message:"L’identificativo OneSignal sul server non coincide con quello della StracAPP."},{status:503});
  try {
    const response=await fetch("https://api.onesignal.com/notifications?c=push",{
      method:"POST", headers:{"Content-Type":"application/json",Authorization:"Key "+key},
      body:JSON.stringify({app_id:appId,target_channel:"push",...(p.audience==="test"?{include_subscription_ids:[p.subscriptionId]}:{included_segments:["Subscribed Users"]}),headings:{it:p.title,en:p.title},contents:{it:p.message,en:p.message},url:"https://app.stracaganass.com/?screen="+p.destination,idempotency_key:p.requestId,...(p.sendAfter?{send_after:p.sendAfter}:{})}),
      signal:AbortSignal.timeout(7000)
    });
    const data=await response.json().catch(()=>null);
    if (!response.ok || !data?.id) {
      const status = response.status;
      const errors = Array.isArray(data?.errors) ? data.errors.filter((e: unknown) => typeof e === "string").join(" ").toLowerCase() : "";
      let message = "OneSignal non ha creato la notifica (HTTP " + status + ").";
      if (status === 401 || status === 403) message += " Controllare la chiave API e le autorizzazioni dell’app OneSignal su Vercel.";
      else if (status === 429) message += " Limite di richieste raggiunto; riprovare più tardi.";
      else if (errors.includes("not subscribed") || errors.includes("no subscribers") || errors.includes("no matching") || (response.ok && !data?.id)) message += " Nessun destinatario attivo confermato: verificare l’iscrizione del dispositivo in OneSignal.";
      else if (status === 400 || status === 422) message += " Richiesta rifiutata: verificare i parametri e la configurazione OneSignal.";
      else message += " Verificare il pannello OneSignal prima di riprovare.";
      console.error("OneSignal dispatch rejected", {status, hasNotificationId: Boolean(data?.id), hasErrors: Boolean(data?.errors)});
      return NextResponse.json({message},{status:502});
    }
    return NextResponse.json({ok:true,id:data.id});
  } catch {return NextResponse.json({message:"Esito non confermato. Verifica OneSignal prima di riprovare."},{status:502});}
}

export async function GET() {
  if (!process.env.ADMIN_COOKIE_SECRET || !(await isAdminAuthenticated())) return NextResponse.json({message:"Non autorizzato."},{status:401});
  const appId=process.env.ONESIGNAL_APP_ID, key=process.env.ONESIGNAL_REST_API_KEY;
  if(appId!=="dbcc4574-fe7f-4dc2-ac5a-0d3babdfa9b3" || !key) return NextResponse.json({message:"Configurazione OneSignal mancante o errata."},{status:503});
  try {
    const response=await fetch("https://api.onesignal.com/notifications?app_id="+appId+"&limit=50&offset=0",{headers:{Authorization:"Key "+key},cache:"no-store",signal:AbortSignal.timeout(7000)});
    const data=await response.json();
    if(!response.ok || !Array.isArray(data.notifications)) return NextResponse.json({message:"Storico OneSignal non disponibile (HTTP "+response.status+")."},{status:502});
    const num=(v:unknown)=>typeof v==="number" && Number.isFinite(v)?v:null;
    const str=(v:unknown)=>typeof v==="string"?v.slice(0,500):"";
    const items=data.notifications.map((n:any)=>({id:str(n.id),title:str(n.headings?.it||n.headings?.en),message:str(n.contents?.it||n.contents?.en),queuedAt:num(n.queued_at),sendAfter:num(n.send_after),completedAt:num(n.completed_at),canceled:n.canceled===true,successful:num(n.successful),failed:num(n.failed),errored:num(n.errored),received:num(n.received),converted:num(n.converted)})).filter((n:any)=>n.id&&n.message);
    return NextResponse.json({items},{headers:{"Cache-Control":"private, no-store"}});
  } catch {return NextResponse.json({message:"Impossibile leggere lo storico OneSignal."},{status:502});}
}
