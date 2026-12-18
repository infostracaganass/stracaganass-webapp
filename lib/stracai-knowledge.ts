// Public, fixed WordPress page. No user-controlled fetch destinations.
export const STRACAPEDIA_URL="https://stracaganass.com/stracai-knowledge/";
type Passage={heading:string,text:string};
let cached:{passages:Passage[],expires:number}|undefined;
let pending:Promise<Passage[]>|undefined;
const decode=(s:string)=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|rsquo|lsquo|ndash|mdash|egrave|eacute|agrave|igrave|ograve|ugrave);/gi,(whole,key:string)=>{
 const k=key.toLowerCase();
 if(k.startsWith("#")){const n=k.startsWith("#x")?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):" ";}
 const map:Record<string,string>={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",rsquo:"’",lsquo:"‘",ndash:"–",mdash:"—",egrave:"è",eacute:"é",agrave:"à",igrave:"ì",ograve:"ò",ugrave:"ù"};return map[k]??whole;
});
const clean=(s:string)=>decode(s.replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
export function parseKnowledge(html:string):Passage[]{
 // Isolate only the deliberately marked WordPress group, never navigation/footer.
 const start=/<div\b[^>]*class=["'][^"']*\bstracai-knowledge\b[^"']*["'][^>]*>/i.exec(html);
 if(!start)return [];
 const rest=html.slice(start.index+start[0].length);
 // Match the corresponding closing div, including nested blocks.
 const tags=/<\/?div\b[^>]*>/gi;let depth=1,end=-1,m:RegExpExecArray|null;
 while((m=tags.exec(rest))){depth+=m[0].startsWith("</")?-1:1;if(depth===0){end=m.index;break;}}
 if(end<0)return [];
 const body=rest.slice(0,end).replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," ");
 const blocks=/<(h[2-6]|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
 let heading="Introduzione";const passages:Passage[]=[];
 while((m=blocks.exec(body))){
  const text=clean(m[2]);if(!text)continue;
  if(/^h[2-6]$/i.test(m[1])){heading=text;continue;}
  // Bibliographic URLs are not evidence of their contents.
  if(/^fonti documentali|^fonti e riferimenti/i.test(heading))continue;
  // Preserve complete paragraphs where possible; split oversized additions with overlap.
  for(let i=0;i<text.length;i+=1000){passages.push({heading,text:text.slice(Math.max(0,i-120),i+1000)});}
 }
 return passages;
}
async function fetchPassages():Promise<Passage[]>{
 try{
  const r=await fetch(STRACAPEDIA_URL,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000),headers:{Accept:"text/html","User-Agent":"StracAI/1.1.1 (+https://stracaganass.com/)"}});
  if(!r.ok||!r.headers.get("content-type")?.includes("text/html")||!r.body)return [];
  const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,html="";
  try{while(true){const part=await reader.read();if(part.done){html+=decoder.decode();break;}size+=part.value.length;if(size>1500000)return [];html+=decoder.decode(part.value,{stream:true});}}finally{await reader.cancel().catch(()=>{});}
  const passages=parseKnowledge(html);
  if(passages.length)cached={passages,expires:Date.now()+15*60*1000};
  return passages;
 }catch{return [];}
}
async function getPassages(){
 if(cached&&cached.expires>Date.now())return cached.passages;
 if(!pending)pending=fetchPassages().finally(()=>{pending=undefined;});
 return pending;
}
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
const stop=new Set("della delle dello degli nella nelle nello sono siete come cosa quale quali quanto quando dove perche avete essere hanno questa questo quello tutti tutte vostro vostra nostri nostre stracaganass straca guggen the and what when where how about your vous votre les des dans est une ein der die das".split(" "));
const tokens=(s:string)=>normalize(s).match(/[\p{L}\p{N}]+/gu)?.filter(t=>(t.length>=3||/^\d+$/.test(t))&&!stop.has(t))??[];
const synonyms:Record<string,string[]>={nascita:["fondazione","nata","fondata","origini"],nato:["fondazione","nata","fondata"],fondata:["fondazione","nata","origini"],fondatori:["fondazione","origini"],fondazione:["fondata","nata","origini"],vinto:["vittoria","vittorie","premi","classifiche"],vittorie:["vinto","premi","classifiche"],premi:["vittorie","classifiche"],costume:["costumi","tema","temi","vestiti"],tema:["temi","costume","costumi"],suonate:["strumenti","musica","repertorio"],musicisti:["organico","persone","strumenti"],membri:["organico","persone","musicisti"],sponsor:["sponsorizzazioni","sostenere"],sede:["stallone","lavizzari"],storia:["fondazione","origini","storica"],founded:["fondazione","fondata"],history:["storia","fondazione"],wins:["vittorie","premi"],costumes:["costumi","temi"],instruments:["strumenti"],geschichte:["storia","fondazione"],instrumente:["strumenti"],histoire:["storia","fondazione"]};
export function selectKnowledge(question:string,passages:Passage[]){
 const words=[...new Set(tokens(question))];if(!words.length)return [];
 const years=words.filter(w=>/^(19|20)\d{2}$/.test(w));
 const scored=passages.map((p,i)=>{
  const title=new Set(tokens(p.heading)),body=new Set(tokens(p.text));
  let score=0;
  for(const w of words){
   if(title.has(w))score+=5;
   if(body.has(w))score+=3;
   for(const synonym of synonyms[w]??[]){if(title.has(synonym))score+=2;if(body.has(synonym))score+=1;}
  }
  if(years.length){const matches=years.filter(y=>body.has(y)||title.has(y)).length;score+=matches*8;if(!matches)score-=5;}
  // Dynamic agenda is authoritative; historical schedules should not answer future-event questions.
  if(/prossim|futur|oggi|domani|next|upcoming/i.test(question)&&/archivio del programma|manifestazioni storiche|tracce storiche/i.test(p.heading))score-=20;
  return {p,i,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i);
 const out:Passage[]=[];let chars=0;
 for(const {p} of scored){if(out.length>=5)break;const n=p.heading.length+p.text.length+40;if(chars+n>3200)continue;if(out.some(x=>x.heading===p.heading&&x.text===p.text))continue;out.push(p);chars+=n;}
 return out;
}
export async function knowledgeContext(question:string){return selectKnowledge(question,await getPassages());}
