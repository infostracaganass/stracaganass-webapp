(()=>{
"use strict";
const mount=document.getElementById("straca-christmas-countdown");
if(!mount||mount.dataset.ready)return;
mount.dataset.ready="1";
const target=Date.parse("2026-12-23T18:30:00+01:00"), end=Date.parse("2027-01-01T18:00:00+01:00");
if(Date.now()>=end)return;
const root=mount.attachShadow({mode:"open"});
root.innerHTML=`<style>
:host{display:block;max-width:1180px;margin:16px auto;box-sizing:border-box}
:host([hidden]){display:none}
*{box-sizing:border-box}
.banner{position:relative;overflow:hidden;border-radius:20px;padding:18px;background:linear-gradient(125deg,#103560,#17447E 65%,#23588e);color:white;font:inherit;text-align:center;box-shadow:0 6px 18px #17447e22}
.layout{display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap}
.gift{font-size:64px;line-height:1.15;display:inline-block;transform-origin:50% 90%;animation:wobble 4s ease-in-out infinite}
@keyframes wobble{0%,65%,100%{transform:rotate(0)}72%{transform:rotate(-8deg)}80%{transform:rotate(8deg)}88%{transform:rotate(-4deg)}}
@media(prefers-reduced-motion:reduce){.gift{animation:none}}
.copy{flex:1 1 220px;min-width:0}.eyebrow{font-size:10px;color:#FFD647;letter-spacing:1.5px;font-weight:700}
h2{font:inherit;font-size:clamp(21px,4vw,32px);font-weight:700;margin:6px 0;color:white}
p{font-size:14px;margin:6px 0;color:white}
.clock{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-width:360px;margin:12px auto}
.unit{background:#ffffff16;border:1px solid #ffffff30;border-radius:10px;padding:8px 3px}
.num{display:block;font-size:clamp(20px,5vw,30px);font-weight:700;color:#FFD647;font-variant-numeric:tabular-nums;line-height:1.1}
.label{display:block;font-size:10px;margin-top:4px}
.links{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:12px}
a{display:inline-block;border-radius:100px;background:#FFD647;color:#17447E!important;text-decoration:none;padding:9px 15px;font-size:13px;font-weight:600}
a:focus-visible{outline:3px solid white;outline-offset:3px}
[hidden]{display:none!important}
@media(max-width:480px){.layout{gap:6px}.gift{font-size:46px}.banner{padding:13px}.copy{flex-basis:100%}}
</style><section class="banner" aria-label="Video di Natale Stracaganass"><div class="layout"><div class="gift" aria-hidden="true">🎁</div><div class="copy"><div class="eyebrow">STRACA CHRISTMAS SPECIAL 2026</div><h2>Cosa c'è nel pacco?</h2><p id="intro">Il mistero sta per essere svelato...</p><div class="clock" aria-label="Conto alla rovescia"><div class="unit"><span class="num" id="d">–</span><span class="label">Giorni</span></div><div class="unit"><span class="num" id="h">–</span><span class="label">Ore</span></div><div class="unit"><span class="num" id="m">–</span><span class="label">Min</span></div><div class="unit"><span class="num" id="s">–</span><span class="label">Sec</span></div></div><p id="date">23 dicembre · ore 18:30 · Instagram e Facebook</p><div class="links" hidden><a href="https://www.instagram.com/stracaganass/" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://www.facebook.com/Stracaganass" target="_blank" rel="noopener noreferrer">Facebook</a></div></div></div></section>`;
// Desktop website only: keep the app and mobile layout untouched.
if(mount.closest(".wp-block-post-content")){
  const desktop=matchMedia("(min-width: 1024px)");
  const style=document.createElement("style");
  style.textContent="@media(min-width:1024px){:host{width:calc(100% - 2 * clamp(16px,4.5vw,64px))!important;max-width:none!important;margin:16px auto!important}.banner{padding:26px 32px}.layout{flex-wrap:nowrap;gap:24px}.gift{font-size:76px;flex:0 0 auto}.copy{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto auto auto;column-gap:32px;align-items:center;text-align:left}.eyebrow,h2,#intro{grid-column:1}.eyebrow{grid-row:1}h2{grid-row:2}#intro{grid-row:3}.clock{grid-column:2;grid-row:1 / span 2;width:100%;max-width:420px;margin:0 auto;text-align:center}#date{grid-column:2;grid-row:3;text-align:center}.links{grid-column:2;grid-row:1 / span 2;margin:0;align-self:center}}";
  root.appendChild(style);
  // WordPress theme constrains direct children; match the full-width section below.
  const apply=()=>{
    if(desktop.matches){
      mount.style.setProperty("max-width","none","important");
      mount.style.setProperty("width","calc(100% - 2 * clamp(16px, 4.5vw, 64px))","important");
    }else{
      mount.style.removeProperty("max-width");
      mount.style.removeProperty("width");
    }
  };
  apply();
  desktop.addEventListener("change",apply);
}
let timer;
const update=()=>{
const now=Date.now();
if(now>=end){mount.hidden=true;clearInterval(timer);return}
if(now>=target){root.querySelector(".clock").hidden=true;root.getElementById("intro").textContent="È arrivato il momento di scoprire il mistero!";root.getElementById("date").textContent="Il video di Natale sui nostri social";root.querySelector(".links").hidden=false;return}
const total=Math.ceil((target-now)/1000);
const values=[Math.floor(total/86400),Math.floor(total%86400/3600),Math.floor(total%3600/60),total%60];
["d","h","m","s"].forEach((id,i)=>{root.getElementById(id).textContent=String(values[i]).padStart(2,"0")});
};
update();mount.hidden=false;timer=setInterval(update,1000);
})();