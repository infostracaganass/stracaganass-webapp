import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const day = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
const nextDay = (s: string) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate()+1); return d.toISOString().slice(0,10); };
const compact = (s: string) => s.replace(/-/g, "");
function fold(s: string) {
  const encoder = new TextEncoder();
  let line = "", result = "";
  for (const ch of s) {
    if (encoder.encode(line + ch).length > 75) { result += line + "\r\n"; line = " "; }
    line += ch;
  }
  return result + line;
}

export async function GET() {
  const today = day(new Date());
  const { data, error } = await db.from("events")
    .select("id,title,date,place,visible")
    .eq("visible", true)
    .gte("date", today)
    .order("date", { ascending: true }).order("id", { ascending: true });
  if (error) return new Response("Calendario temporaneamente non disponibile", { status: 503, headers: { "Cache-Control": "no-store" } });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Stracaganass//Agenda pubblica//IT","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:Stracaganass"];
  for (const e of data ?? []) {
    if (e.visible !== true || !validDate(e.date) || e.date < today) continue;
    lines.push("BEGIN:VEVENT", "UID:" + escapeText(String(e.id)) + "@stracaganass.com", "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + compact(e.date), "DTEND;VALUE=DATE:" + compact(nextDay(e.date)),
      "SUMMARY:" + escapeText(e.title), "CLASS:PUBLIC");
    if (e.place) lines.push("LOCATION:" + escapeText(e.place));
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", { headers: {
    "Content-Type": "text/calendar; charset=utf-8",
    "Cache-Control": "public, max-age=0, s-maxage=300, must-revalidate"
  }});
}
