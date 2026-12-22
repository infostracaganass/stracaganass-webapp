import {NextRequest,NextResponse} from "next/server";
import {isAdminAuthenticated} from "@/lib/admin";
import {db} from "@/lib/db";
import {notifyShopOrder,shopMailConfigured} from "@/lib/shop-mail";
import {randomUUID} from "node:crypto";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:NextRequest){
 if(process.env.VERCEL_ENV!=="preview")return reply({message:"Test disponibile solo in Preview."},403);
 if(!process.env.ADMIN_COOKIE_SECRET||!await isAdminAuthenticated()||req.headers.get("origin")!==req.nextUrl.origin)return reply({message:"Non autorizzato."},403);
 if(!shopMailConfigured())return reply({message:"Configurazione e-mail mancante."},503);
 const {data:stock,error}=await db.from("shop_stock").select("sku,quantity");
 if(error)return reply({message:"Magazzino non accessibile."},503);
 const items={M:1,Pins:1};
 if(!stock.some(x=>x.sku==="M"&&x.quantity>0)||!stock.some(x=>x.sku==="Pins"&&x.quantity>0))return reply({message:"Scorte insufficienti per il test."},409);
 const customer={firstName:"TEST",lastName:"STRACA – NON SPEDIRE",address:"TEST – NON SPEDIRE",postcode:"6500",city:"TEST",email:"info@stracaganass.com",note:"Ordine tecnico di collaudo. Non spedire e non fatturare."};
 const requestId=randomUUID();
 const {data:order,error:placeError}=await db.rpc("shop_place_order",{p_request:requestId,p_customer:customer,p_items:items});
 if(placeError||!order?.id)return reply({message:"Creazione ordine di prova non riuscita."},503);
 let email={admin:false,customer:false};let restored=false;let decrementVerified=false;
 try{
  const {data:after}=await db.from("shop_stock").select("sku,quantity");
  decrementVerified=Object.keys(items).every(k=>after?.find(x=>x.sku===k)?.quantity===Number(stock.find(x=>x.sku===k)?.quantity)-1);
  email=await notifyShopOrder(order,customer,items);
 }finally{
  const {error:cancelError}=await db.rpc("shop_cancel_order",{p_id:order.id});
  restored=!cancelError;
 }
 const {data:finalStock}=await db.from("shop_stock").select("sku,quantity");
 const stockVerified=Object.keys(items).every(k=>finalStock?.find(x=>x.sku===k)?.quantity===stock.find(x=>x.sku===k)?.quantity);
 return reply({reference:order.id,total:order.total,totalVerified:order.total===30,decrementVerified,restored,stockVerified,email,warning:restored?null:"Annullare manualmente l'ordine TEST dal pannello admin."},restored?200:500);
}
