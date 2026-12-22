import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/db";
import {isAdminAuthenticated} from "@/lib/admin";
import {z} from "zod";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const allowed=async()=>Boolean(process.env.ADMIN_COOKIE_SECRET)&&await isAdminAuthenticated();
export async function GET(){
 if(!await allowed())return reply({message:"Non autorizzato."},401);
 const [stock,orders]=await Promise.all([db.from("shop_stock").select("sku,quantity"),db.from("shop_orders").select("id,created_at,customer,items,total_chf,status").order("created_at",{ascending:false}).limit(200)]);
 if(stock.error||orders.error)return reply({message:"Magazzino o ordini non disponibili."},503);
 return reply({stock:stock.data,orders:orders.data});
}
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("cancel"),id:z.string().uuid()}),
 z.object({action:z.literal("stock"),sku:z.enum(["XS","S","M","L","XL","XXL","3XL","4XL","Pins"]),quantity:z.number().int().min(0).max(10000),expected:z.number().int().min(0).max(10000)}),
 z.object({action:z.literal("status"),id:z.string().uuid(),status:z.enum(["new","shipped","paid"]),expected:z.enum(["new","shipped","paid"])})
]);
export async function PATCH(req:NextRequest){
 if(!await allowed()||req.headers.get("origin")!==req.nextUrl.origin)return reply({message:"Non autorizzato."},403);
 let p;try{const raw=await req.text();if(raw.length>4096)return reply({message:"Dati troppo lunghi."},413);p=schema.safeParse(JSON.parse(raw));}catch{return reply({message:"Dati non validi."},400);}
 if(!p.success)return reply({message:"Dati non validi."},400);
 const x=p.data;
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
