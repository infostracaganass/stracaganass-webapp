import {WEB_SOURCES} from "./stracai-sources";
const cache=new Map<string,{text:string,expires:number}>();
async function readPage(url:string){
 const old=cache.get(url);if(old&&old.expires>Date.now())return old.text;
 let text="";
 try{
  const res=await fetch(url,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(3500),headers:{Accept:"text/html","User-Agent":"StracAI/1.1 (+https://stracaganass.com/)"}});
  if(!res.ok||!res.headers.get("content-type")?.includes("text/html")||!res.body)return "";
  const reader=res.body.getReader(),decoder=new TextDecoder();let bytes=0,html="";
  try{while(bytes<240000){const part=await reader.read();if(part.done)break;const chunk=part.value.subarray(0,240000-bytes);bytes+=chunk.length;html+=decoder.decode(chunk,{stream:true});}}finally{await reader.cancel().catch(()=>{});}
  text=html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi," ").replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/\s+/g," ").trim().slice(0,16000);
 }catch{return "";}
 if(text)cache.set(url,{text,expires:Date.now()+3600000});return text;
}
export async function externalContext(question:string,ids:unknown){
 if(!Array.isArray(ids))return [];
 const q=question.toLowerCase();
 // Prefer internal data for Straca-specific questions; external lookup is topic-based, not open web search.
 if(!/carneval|guggen|rabadan|nebiopoli|stortason|regnant|arsi|fasnacht|carnival|manifestazion|corteo|ticino/.test(q))return [];
 if(/stracaganass|stracapp|nostr[aeoi]|vostr[aeoi]/.test(q)&&!/rabadan|nebiopoli|stortason|arsi|altr[ei]|carnevali/.test(q))return [];
 const selected=WEB_SOURCES.filter(s=>ids.includes(s.id)).map(s=>({s,score:s.terms.reduce((n,t)=>n+(q.includes(t)?1:0),0)})).sort((a,b)=>b.score-a.score).slice(0,2);
 return (await Promise.all(selected.map(async({s})=>{const text=await readPage(s.url);if(!text)return null;
 const words=q.split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>3);const lower=text.toLowerCase();
 const match=words.map(w=>lower.indexOf(w)).filter(i=>i>=0).sort((a,b)=>a-b)[0]??0;
 const excerpt=text.slice(Math.max(0,match-350),Math.max(0,match-350)+1800);
 return {label:s.label,url:s.url,text:excerpt};}))).filter((s):s is NonNullable<typeof s>=>s!==null);
}
