"use client";
import {useEffect,useRef,useState} from "react";
import {Bot,X,Send,RefreshCw} from "lucide-react";
import {WEB_SOURCES,OFFICIAL_LINKS} from "@/lib/stracai-sources";
type Message={role:"user"|"assistant";text:string;sources?:{label:string;url:string}[]};
type Settings={enabled:boolean;web_enabled:boolean;welcome:string;knowledge:string;daily_limit:number;visitor_limit:number;ai_model?:"gemma"|"apertus";stracapedia_enabled?:boolean;external_enabled?:boolean;external_show_links?:boolean;external_source_ids?:string[]};
const fallback="Uè! Sono la StracAI. Cosa vuoi sapere della Straca?";
async function request(path:string,options?:RequestInit){
 const r=await fetch(path,{cache:"no-store",...options,headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(30000)});
 const j=await r.json();if(!r.ok)throw new Error(j.message||"Servizio non disponibile.");return j;
}
export function StracAIChat({open,onClose}:{open:boolean;onClose:()=>void}){
 const [enabled,setEnabled]=useState(false),[ready,setReady]=useState(false),[welcome,setWelcome]=useState(fallback),[question,setQuestion]=useState(""),[messages,setMessages]=useState<Message[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const dialog=useRef<HTMLDialogElement>(null),messagesPane=useRef<HTMLDivElement>(null),heading=useRef<HTMLDivElement>(null),lock=useRef(false);
 useEffect(()=>{if(!open)return;setReady(false);setError("");request("/api/stracai").then(j=>{setEnabled(j.enabled);setWelcome(j.welcome);}).catch(()=>setEnabled(false)).finally(()=>setReady(true));},[open]);
 useEffect(()=>{
  const d=dialog.current;if(!d||!open)return;
  const root=document.documentElement,body=document.body;
  const x=window.scrollX,y=window.scrollY;
  const previous={overflow:root.style.overflow,position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,paddingRight:body.style.paddingRight};
  const scrollbar=Math.max(0,window.innerWidth-root.clientWidth);
  const padding=parseFloat(getComputedStyle(body).paddingRight)||0;
  root.style.overflow="hidden";
  body.style.position="fixed";body.style.top=-y+"px";body.style.left=-x+"px";body.style.width="100%";
  if(scrollbar)body.style.paddingRight=(padding+scrollbar)+"px";
  if(!d.open)d.showModal();
  if(window.matchMedia("(max-width: 600px), (hover: none) and (pointer: coarse)").matches)heading.current?.focus({preventScroll:true});
  return ()=>{
   if(d.open)d.close();
   root.style.overflow=previous.overflow;
   body.style.position=previous.position;body.style.top=previous.top;body.style.left=previous.left;body.style.width=previous.width;body.style.paddingRight=previous.paddingRight;
   window.scrollTo({left:x,top:y,behavior:"instant"});
  };
 },[open]);
 useEffect(()=>{if(open&&messagesPane.current)messagesPane.current.scrollTop=messagesPane.current.scrollHeight;},[messages,busy,error,open]);
 async function send(q:string){q=q.trim();if(!q||q.length>500||lock.current||!enabled)return;lock.current=true;setBusy(true);setError("");setQuestion("");setMessages(m=>[...m,{role:"user" as const,text:q}].slice(-20));
 try{const j=await request("/api/stracai",{method:"POST",body:JSON.stringify({question:q})});setMessages(m=>[...m,{role:"assistant",text:j.answer,sources:j.sources}]);}catch(e){setError(e instanceof Error?e.message:"Servizio non disponibile.");}finally{lock.current=false;setBusy(false);}}
 return <dialog ref={dialog} className="stracai-dialog" onCancel={e=>{e.preventDefault();onClose();}} aria-label="StracAI" style={{padding:0,border:"1px solid #DCE7F4",borderRadius:22,width:"min(94vw,560px)",maxHeight:"86dvh",color:"#17447E",background:"white",boxShadow:"0 12px 60px #17447e44"}}>
 <div style={{display:"flex",alignItems:"center",gap:12,background:"#17447E",color:"white",padding:16}}><Bot color="#FFD647" size={30}/><div ref={heading} tabIndex={-1} className="stracai-heading" style={{flex:1,fontSize:21,fontWeight:600}}>StracAI<span style={{display:"block",fontSize:10,fontWeight:700,letterSpacing:"0.08em",lineHeight:1.3,marginTop:2}}>🇨🇭 SWISS EDITION</span></div><button type="button" className="stracai-close" aria-label="Chiudi StracAI" onClick={onClose} style={{background:"transparent",border:0,color:"white",cursor:"pointer"}}><X/></button></div>
 <div ref={messagesPane} className="stracai-messages" style={{padding:14,maxHeight:"45dvh",overflowY:"auto",display:"grid",gap:10}}><div style={{background:"#EAF3FF",padding:12,borderRadius:14}}>{welcome}</div>
 {!ready?<p>Caricamento…</p>:!enabled?<p>La StracAI è temporaneamente non disponibile.</p>:null}
 {messages.map((m,i)=><div key={i} style={{justifySelf:m.role==="user"?"end":"start",maxWidth:"94%",background:m.role==="user"?"#FFF5CE":"#EAF3FF",borderRadius:14,padding:12,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{m.text}{m.sources?.length?<div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:8,fontSize:12}}>{m.sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}</div>:null}</div>)}
 {busy?<small>La StracAI sta pensando…</small>:null}{error?<p role="alert" style={{color:"#C92736"}}>{error}</p>:null}
 </div>
 {enabled&&ready?<div style={{padding:14,borderTop:"1px solid #DCE7F4"}}>
 <form onSubmit={e=>{e.preventDefault();void send(question);}} style={{display:"flex",gap:8}}><input aria-label="Domanda" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={500} placeholder="Chiedi qualcosa alla StracAI…" style={{flex:1,minWidth:0,padding:10,border:"1px solid #DCE7F4",borderRadius:12,fontSize:16}}/><button type="submit" disabled={busy||!question.trim()} aria-label="Invia" style={{background:"#FFD647",color:"#17447E",border:0,borderRadius:12,padding:12}}><Send size={19}/></button></form>
 <small style={{display:"block",marginTop:8,color:"#64748b"}}>Risposte IA, possibili errori.</small><details style={{fontSize:12,color:"#64748b",marginTop:3}}><summary style={{cursor:"pointer"}}>Info e privacy</summary><div>Le domande sono elaborate da Cloudflare. Evita di condividere dati personali. Ogni domanda è indipendente.</div></details></div>:null}
 </dialog>;
}
export function StracAIAdmin(){
 const [cfg,setCfg]=useState<Settings|null>(null),[used,setUsed]=useState(0),[configured,setConfigured]=useState(false),[apertusAvailable,setApertusAvailable]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const load=async()=>{setBusy(true);try{const j=await request("/api/admin/stracai");setCfg(j.settings);setUsed(j.used);setConfigured(j.configured);setApertusAvailable(j.apertusAvailable===true);setMsg("");}catch(e){setMsg(e instanceof Error?e.message:"Errore");}finally{setBusy(false);}};
 useEffect(()=>{void load();},[]);
 const save=async()=>{if(!cfg)return;setBusy(true);try{await request("/api/admin/stracai",{method:"PATCH",body:JSON.stringify(cfg)});setMsg("Impostazioni salvate.");}catch(e){setMsg(e instanceof Error?e.message:"Errore");}finally{setBusy(false);}};
 const inputStyle={padding:10,borderRadius:10,border:"1px solid #DCE7F4",width:"100%",color:"#17447E",fontSize:16};
 return <div style={{display:"grid",gap:12}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><strong>StracAI · gestione</strong><button type="button" disabled={busy} onClick={()=>void load()} aria-label="Aggiorna statistiche"><RefreshCw size={16}/></button></div>
 {cfg?<><div>Richieste riservate oggi (UTC): {used} / {cfg.daily_limit}</div><div>{configured?"Collegamento configurato (da testare).":"Attivazione server non confermata."}</div>
 <label><input type="checkbox" checked={cfg.enabled} disabled={!configured||busy} onChange={e=>setCfg({...cfg,enabled:e.target.checked})}/> StracAI attiva</label>
 {cfg.ai_model!==undefined?<div style={{display:"grid",gap:6,border:"1px solid #DCE7F4",borderRadius:12,padding:12}}><strong>Motore IA</strong><label><input type="radio" name="stracai-model" checked={cfg.ai_model==="gemma"} onChange={()=>setCfg({...cfg,ai_model:"gemma"})}/> Google Gemma 4</label><label><input type="radio" name="stracai-model" disabled={!apertusAvailable} checked={cfg.ai_model==="apertus"} onChange={()=>setCfg({...cfg,ai_model:"apertus"})}/> Apertus 1.5 8B · Svizzera</label><small>{apertusAvailable?"Accesso gratuito dichiarato dal gestore; modello da collaudare.":"Apertus: accesso gratuito non ancora confermato."}</small></div>:<small>Selettore IA: aggiornamento database 1.1.2 necessario.</small>}
 <label><input type="checkbox" checked={cfg.web_enabled} onChange={e=>setCfg({...cfg,web_enabled:e.target.checked})}/> Consulta homepage pubblica Stracaganass</label>
 {typeof cfg.stracapedia_enabled==="boolean"?<div style={{display:"grid",gap:6,border:"1px solid #DCE7F4",borderRadius:12,padding:12}}><strong>STRACAPEDIA · Base di conoscenza</strong><label><input type="checkbox" checked={cfg.stracapedia_enabled} onChange={e=>setCfg({...cfg,stracapedia_enabled:e.target.checked})}/> Consulta STRACAPEDIA</label><a href="https://stracaganass.com/stracai-knowledge/" target="_blank" rel="noopener noreferrer">Apri la base di conoscenza</a><small>Seleziona i passaggi pertinenti della pagina pubblica. Aggiornamenti automatici, cache fino a 15 minuti per istanza.</small></div>:<small>STRACAPEDIA: aggiornamento database 1.1.1 necessario.</small>}
 {typeof cfg.external_enabled==="boolean"?<div style={{display:"grid",gap:8,border:"1px solid #DCE7F4",borderRadius:12,padding:12}}>
 <strong>Fonti web esterne autorizzate</strong>
 <label><input type="checkbox" checked={cfg.external_enabled} onChange={e=>setCfg({...cfg,external_enabled:e.target.checked})}/> Consulta fonti esterne</label>
 <label><input type="checkbox" checked={cfg.external_show_links!==false} onChange={e=>setCfg({...cfg,external_show_links:e.target.checked})}/> Mostra link delle fonti esterne consultate</label>
 {WEB_SOURCES.map(s=><label key={s.id}><input type="checkbox" checked={(cfg.external_source_ids??[]).includes(s.id)} onChange={e=>setCfg({...cfg,external_source_ids:e.target.checked?[...new Set([...(cfg.external_source_ids??[]),s.id])]:(cfg.external_source_ids??[]).filter(id=>id!==s.id)})}/> <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></label>)}
 <small>Massimo due pagine per domanda. Le fonti possono essere disattivate individualmente.</small>
 <strong>Link ufficiali (social e Maps: solo collegamenti)</strong>
 {OFFICIAL_LINKS.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
 </div>:<small>Fonti esterne: aggiornamento database 1.1 necessario.</small>}
 <label>Messaggio di benvenuto<input style={inputStyle} maxLength={300} value={cfg.welcome} onChange={e=>setCfg({...cfg,welcome:e.target.value})}/></label>
 <label>Conoscenze e FAQ pubbliche<textarea style={inputStyle} rows={6} maxLength={4000} value={cfg.knowledge} onChange={e=>setCfg({...cfg,knowledge:e.target.value})}/></label>
 <label>Limite giornaliero complessivo (1–100)<input style={inputStyle} type="number" min={1} max={100} value={cfg.daily_limit} onChange={e=>setCfg({...cfg,daily_limit:Number(e.target.value)})}/></label>
 <label>Limite per connessione IP (1–10)<input style={inputStyle} type="number" min={1} max={10} value={cfg.visitor_limit} onChange={e=>setCfg({...cfg,visitor_limit:Number(e.target.value)})}/></label>
 <button type="button" disabled={busy} onClick={()=>void save()} style={{background:"#FFD647",color:"#17447E",border:0,borderRadius:24,padding:12}}>Salva impostazioni</button></>:null}
 {msg?<div role="status">{msg}</div>:null}</div>;
}