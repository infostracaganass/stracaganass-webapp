import { getTodayBirthdays } from "@/lib/birthdays";

export const dynamic = "force-dynamic";

export function GET() {
  const names = getTodayBirthdays().map(item => item.name);
  const message = names.length ? "Buon compleanno " + names.join(", ") + "!" : "";
  const payload = JSON.stringify(message).replace(/</g, "\\u003c");
  const script = `(()=>{const message=${payload};const mount=document.getElementById("straca-birthday-greeting");if(!mount||!message)return;const box=document.createElement("div");box.style.cssText="display:flex;align-items:center;gap:12px;background:#FFF5CE;color:#17447E;border:1px solid #F4E2A1;border-radius:16px;padding:14px 20px;margin:0 auto 12px;max-width:1180px;box-sizing:border-box";const icon=document.createElement("span");icon.textContent="🎂";icon.setAttribute("aria-hidden","true");icon.style.cssText="font-size:24px;line-height:1;flex-shrink:0";const text=document.createElement("div");const title=document.createElement("strong");title.textContent=message;title.style.cssText="display:block;font-size:16px;line-height:1.4";const subtitle=document.createElement("span");subtitle.textContent="Tantissimi auguri dalla Straca!";subtitle.style.cssText="display:block;font-size:14px;line-height:1.4";text.append(title,subtitle);box.append(icon,text);mount.replaceChildren(box);mount.hidden=false;})();`;
  return new Response(script,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
}
