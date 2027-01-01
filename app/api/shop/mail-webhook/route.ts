import {NextRequest,NextResponse} from "next/server";
import {createHmac,timingSafeEqual} from "node:crypto";
import {db} from "@/lib/db";
export const runtime="nodejs";
const statuses:Record<string,string>={"email.sent":"accepted","email.delivered":"delivered","email.bounced":"bounced","email.complained":"complained","email.delivery_delayed":"delivery_delayed","email.failed":"failed","email.suppressed":"suppressed"};
export async function POST(req:NextRequest){
 const secret=process.env.RESEND_SHOP_WEBHOOK_SECRET;
 if(!secret?.startsWith("whsec_"))return new NextResponse("Unavailable",{status:503});
 const id=req.headers.get("svix-id"),ts=req.headers.get("svix-timestamp"),sig=req.headers.get("svix-signature");
 if(!id||!ts||!sig||!/^\d+$/.test(ts)||Math.abs(Date.now()/1000-Number(ts))>300)return new NextResponse("Invalid signature",{status:401});
 if(Number(req.headers.get("content-length")||0)>65536)return new NextResponse("Too large",{status:413});
 const raw=await req.text();if(raw.length>65536)return new NextResponse("Too large",{status:413});
 const expected=createHmac("sha256",Buffer.from(secret.slice(6),"base64")).update(id+"."+ts+"."+raw).digest();
 const valid=sig.split(" ").some(s=>{const [v,b]=s.split(",");if(v!=="v1"||!b)return false;const got=Buffer.from(b,"base64");return got.length===expected.length&&timingSafeEqual(got,expected);});
 if(!valid)return new NextResponse("Invalid signature",{status:401});
 let e;try{e=JSON.parse(raw);}catch{return new NextResponse("Invalid JSON",{status:400});}
 const status=statuses[e.type];if(!status||typeof e.data?.email_id!=="string"||typeof e.data?.subject!=="string"||!e.data.subject.startsWith("STRACA SHOP"))return NextResponse.json({ignored:true});
 const at=new Date(e.created_at);if(!Number.isFinite(at.getTime()))return new NextResponse("Invalid date",{status:400});
 const {error}=await db.from("shop_mail_events").insert({event_id:id,provider_id:e.data.email_id,status,event_at:at.toISOString()});
 if(error&&error.code!=="23505")return new NextResponse("Retry",{status:503});
 return NextResponse.json({ok:true});
}
