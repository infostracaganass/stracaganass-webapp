import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/db";
import {isAdminAuthenticated} from "@/lib/admin";
import {z} from "zod";
import {notifyShopOrder} from "@/lib/shop-mail";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const allowed=async()=>Boolean(process.env.ADMIN_COOKIE_SECRET)&&await isAdminAuthenticated();
export async function GET(){
 if(!await allowed())return reply({message:"Non autorizzato."},401);
 const [stock,orders]=await Promise.all([db.from("shop_stock").select("sku,quantity"),db.from("shop_orders").select("id,created_at,customer,items,total_chf,status").order("created_at",{ascending:false}).limit(200)]);
 if(stock.error||orders.error)return reply({message:"Magazzino o ordini non disponibili."},503);
 const ids=(orders.data??[]).map(o=>o.id);
 const {data:attempts,error:attemptError}=ids.length?await db.from("shop_mail_attempts").select("order_id,kind,provider_id,status,created_at").in("order_id",ids).order("created_at",{ascending:false}):{data:[],error:null};
 const providers=(attempts??[]).map(a=>a.provider_id).filter(Boolean);
 const {data:events,error:eventError}=providers.length?await db.from("shop_mail_events").select("provider_id,status,event_at").in("provider_id",providers).order("event_at",{ascending:false}):{data:[],error:null};
 const enriched=(orders.data??[]).map(o=>({...o,mail:Object.fromEntries(["admin","customer"].map(k=>{const a=attempts?.find(a=>a.order_id===o.id&&a.kind===k);const e=a?.provider_id?events?.find(e=>e.provider_id===a.provider_id):null;return [k,e?.status??a?.status??"unknown"];}))}));
 return reply({stock:stock.data,orders:enriched,mailMonitoring:!attemptError&&!eventError});
}
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("resend"),id:z.string().uuid(),kind:z.enum(["admin","customer"])}),
 z.object({action:z.literal("cancel"),id:z.string().uuid()}),
 z.object({action:z.literal("stock"),sku:z.enum(["XS","S","M","L","XL","XXL","3XL","4XL","Pins"]),quantity:z.number().int().min(0).max(10000),expected:z.number().int().min(0).max(10000)}),
 z.object({action:z.literal("status"),id:z.string().uuid(),status:z.enum(["new","shipped","paid"]),expected:z.enum(["new","shipped","paid"])})
]);
export async function PATCH(req:NextRequest){
 if(!await allowed()||req.headers.get("origin")!==req.nextUrl.origin)return reply({message:"Non autorizzato."},403);
 let p;try{const raw=await req.text();if(raw.length>4096)return reply({message:"Dati troppo lunghi."},413);p=schema.safeParse(JSON.parse(raw));}catch{return reply({message:"Dati non validi."},400);}
 if(!p.success)return reply({message:"Dati non validi."},400);
 const x=p.data;
 if(x.action==="resend"){
  const {data:order,error}=await db.from("shop_orders").select("id,customer,items,total_chf,status").eq("id",x.id).single();
  if(error||!order||order.status==="cancelled")return reply({message:"Ordine non disponibile o annullato."},409);
  const {data:recent,error:recentError}=await db.from("shop_mail_attempts").select("id").eq("order_id",x.id).eq("kind",x.kind).gte("created_at",new Date(Date.now()-60000).toISOString()).limit(1);
  if(recentError)return reply({message:"Monitoraggio non disponibile."},503);
  if(recent?.length)return reply({message:"Attendi almeno un minuto tra due invii."},429);
  const result=await notifyShopOrder({id:order.id,total:order.total_chf},order.customer,order.items,x.kind,true);
  return result[x.kind]?reply({ok:true,message:"Invio accettato da Resend; consegna da verificare."}):reply({message:"Invio non riuscito."},503);
 }
 if(x.action==="cancel"){
  const {error}=await db.rpc("shop_cancel_order",{p_id:x.id});
  if(error)return reply({message:error.message.includes("ORDER_NOT_NEW")?"Annullamento possibile solo prima della spedizione e del pagamento.":"Annullamento non riuscito."},error.message.includes("ORDER_NOT_NEW")?409:503);
  return reply({ok:true});
 }
 const result=x.action==="stock"?await db.from("shop_stock").update({quantity:x.quantity}).eq("sku",x.sku).eq("quantity",x.expected).select("sku"):await db.from("shop_orders").update({status:x.status}).eq("id",x.id).eq("status",x.expected).select("id");
 if(result.error)return reply({message:"Salvataggio non riuscito."},503);
 if(!result.data?.length)return reply({message:"Dati cambiati nel frattempo. Ricarica."},409);
 return reply({ok:true});
}
