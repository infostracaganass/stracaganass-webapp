import {db} from "@/lib/db";
import {randomUUID} from "node:crypto";
const recipient="info@stracaganass.com";
const adminRecipient=()=>process.env.STRACA_SHOP_ADMIN_EMAIL?.trim()||recipient;
export function shopMailConfigured(){return Boolean(process.env.RESEND_API_KEY?.trim()&&process.env.STRACA_SHOP_MAIL_FROM?.trim());}
export async function notifyShopOrder(order:{id:string;total:number},customer:{firstName:string;lastName:string;email:string},items:Record<string,number>,only?:"admin"|"customer",retry=false){
 const key=process.env.RESEND_API_KEY?.trim(),from=process.env.STRACA_SHOP_MAIL_FROM?.trim();
 if(!key||!from)return {admin:false,customer:false};
 const lines=Object.entries(items).map(([sku,n])=>(sku==="Pins"?"Pin's":"T-Shirt "+sku)+" × "+n).join("\n");
 const summary=lines+"\nSpedizione: CHF 5.–\nTotale: CHF "+order.total+".–\nRiferimento: "+order.id;
 async function send(kind:string,to:string,subject:string,text:string){
  if(only&&only!==kind)return false;
  const attemptKey="straca-shop/"+order.id+"/"+kind+(retry?"/"+randomUUID():"");
  const {data:attempt,error:lookupError}=await db.from("shop_mail_attempts").select("status").eq("attempt_key",attemptKey).maybeSingle();
  if(!lookupError&&attempt&&attempt.status!=="pending"&&attempt.status!=="failed")return true;
  if(!lookupError&&!attempt){const {error}=await db.from("shop_mail_attempts").insert({order_id:order.id,kind,attempt_key:attemptKey});if(error&&error.code==="23505")return false;if(error)console.error("Shop mail tracking unavailable");}
  async function track(status:string,provider_id?:string){const {error}=await db.from("shop_mail_attempts").update({status,updated_at:new Date().toISOString(),...(provider_id?{provider_id}:{})}).eq("attempt_key",attemptKey);if(error)console.error("Shop mail tracking unavailable");}
  try{
   const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":attemptKey},body:JSON.stringify({from,to:[to],reply_to:recipient,subject,text}),signal:AbortSignal.timeout(5000),cache:"no-store"});
   if(!res.ok){console.error("Shop email provider",kind,res.status);await track("failed");return false;}
   const result=await res.json();await track("accepted",typeof result.id==="string"?result.id:undefined);return true;
  }catch{console.error("Shop email unavailable",kind);await track("failed");return false;}
 }
 const [admin,confirmation]=await Promise.all([
  send("admin",adminRecipient(),"STRACA SHOP – Nuovo ordine "+order.id.slice(0,8),"Nuovo ordine registrato.\n"+summary+"\n\nConsulta StracAPP, sezione amministrazione Shop."),
  send("customer",customer.email,"STRACA SHOP – Conferma ordinazione","Ciao "+customer.firstName+"!\n\nGrazie per la tua ordinazione.\n"+summary+"\n\nRiceverai la merce con la polizza QR per il pagamento successivo. Non occorre pagare online. Per domande scrivi a "+recipient+".\n\nVa vorom ben!\nStracaganass")
 ]);
 return {admin,customer:confirmation};
}
