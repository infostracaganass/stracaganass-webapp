import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/db";
import {z} from "zod";
import {notifyShopOrder,shopMailConfigured} from "@/lib/shop-mail";
export const dynamic="force-dynamic";
const origin="https://www.stracaganass.com";
const origins=[origin,"https://stracaganass.com"];
function reply(req:NextRequest,data:unknown,status=200){
const o=req.headers.get("origin")||"";
return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store","Vary":"Origin",...(origins.includes(o)?{"Access-Control-Allow-Origin":o}:{})}});
}
export function OPTIONS(req:NextRequest){const o=req.headers.get("origin")||"";return new NextResponse(null,{status:204,headers:{"Vary":"Origin","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type",...(origins.includes(o)?{"Access-Control-Allow-Origin":o}:{})}});}
export async function GET(req:NextRequest){
if(process.env.STRACA_SHOP_ENABLED!=="true"||!shopMailConfigured())return reply(req,{enabled:false},503);
const {data,error}=await db.from("shop_stock").select("sku,quantity");
return error?reply(req,{enabled:false},503):reply(req,{enabled:true,stock:data});
}
const str=z.string().trim().min(1).max(120);
const schema=z.object({requestId:z.string().uuid(),customer:z.object({firstName:str,lastName:str,address:str,postcode:z.string().regex(/^\d{4}$/),city:str,email:z.string().trim().email().max(200),note:z.string().trim().max(500).optional()}),items:z.record(z.enum(["XS","S","M","L","XL","XXL","3XL","4XL","Pins"]),z.number().int().min(1).max(50)),consent:z.literal(true),website:z.literal("").optional()}).strict();
export async function POST(req:NextRequest){
if(process.env.STRACA_SHOP_ENABLED!=="true"||!shopMailConfigured())return reply(req,{message:"Shop non ancora aperto."},503);
if(!origins.includes(req.headers.get("origin")||""))return reply(req,{message:"Origine non autorizzata."},403);
if(Number(req.headers.get("content-length")||0)>8192)return reply(req,{message:"Dati troppo lunghi."},413);
let parsed;try{const raw=await req.text();if(raw.length>8192)return reply(req,{message:"Dati troppo lunghi."},413);parsed=schema.safeParse(JSON.parse(raw));}catch{return reply(req,{message:"Dati non validi."},400);}
if(!parsed.success||!Object.keys(parsed.data.items).length)return reply(req,{message:"Controlla i dati e le quantità."},400);
const {requestId,customer,items}=parsed.data;
const {data,error}=await db.rpc("shop_place_order",{p_request:requestId,p_customer:customer,p_items:items});
if(error)return reply(req,{message:error.message.includes("OUT_OF_STOCK")?"Disponibilità cambiata: aggiorna il carrello.":"Ordine non registrato. Contattaci a info@stracaganass.com."},error.message.includes("OUT_OF_STOCK")?409:503);
const notification=await notifyShopOrder(data,customer,items);
return reply(req,{order:data,confirmationEmail:notification.customer},201);
}
