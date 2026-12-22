"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StracAIChat, StracAIAdmin } from "./StracAI";
import { getTodayBirthdays } from "@/lib/birthdays";
import { motion } from "framer-motion";
import {
  Bell,
  Bot,
  Home,
  Menu,
  UserRound,
  ChevronRight,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Mail,
  Newspaper,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  AlertTriangle,
  Globe,
Facebook,
Instagram,
MessageCircle,
  XCircle,
  Eye,
  EyeOff,
  Pencil,
  Info,
  PartyPopper,
} from "lucide-react";

type EventItem = {
  id: string;
  created_at?: string;
  title: string;
  date: string;
  time?: string | null;
  place?: string | null;
  description?: string | null;
  food_info?: string | null;
  music_info?: string | null;
  end_time_info?: string | null;
  extra_info?: string | null;
  visible?: boolean;
};

type NewsItem = {
  id: string;
  created_at?: string;
  title: string;
  date: string;
  body?: string | null;
};

type LinkItem = {
  id: string;
  label: string;
  url: string;
};

type AttendanceStatus = "present" | "absent" | "maybe";

type EventResponse = {
  id: string;
  event_id: string;
  name: string;
  status: AttendanceStatus;
  note?: string | null;
  created_at: string;
  updated_at: string;
};

type Config = {
  associationName: string;
  appTitle: string;
  tagline: string;
  links: LinkItem[];
};

const FALLBACK_EVENTS: EventItem[] = [];
const FALLBACK_NEWS: NewsItem[] = [];
const DEFAULT_CONFIG: Config = {
  associationName: "Stracaganass",
  appTitle: "StracApp",
  tagline: "La guggen simpatica",
  links: [
  {
    id: "site",
    label: "Sito ufficiale",
    url: "https://www.stracaganass.com"
  },
  {
    id: "facebook",
    label: "Facebook",
    url: "https://www.facebook.com/Stracaganass"
  },
  {
    id: "instagram",
    label: "Instagram",
    url: "https://www.instagram.com/stracaganass/"
  },
  {
    id: "whatsapp",
    label: "WhatsApp canale",
    url: "https://whatsapp.com/channel/0029Va9XWFk11ulQK0DMLc0R"
  }
],
};

function formatDate(dateString: string) {
  try {
    return new Intl.DateTimeFormat("it-CH", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
}

function getEventCountdown(dateString: string, time?: string | null) {
  try {
    const eventDate = new Date(`${dateString}T${time || "00:00"}`);
    const now = new Date();

    const diff = eventDate.getTime() - now.getTime();

    if (diff <= 0) return null;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days === 0 && hours < 24) {
      if (hours <= 1) return "oggi";
      return `-${hours} ore`;
    }

    if (days === 1) return "domani";

    return `-${days} giorni`;
  } catch {
    return null;
  }
}

function isToday(dateString: string) {
  try {
    const today = new Date();
    const date = new Date(dateString);

    return (
      today.getFullYear() === date.getFullYear() &&
      today.getMonth() === date.getMonth() &&
      today.getDate() === date.getDate()
    );
  } catch {
    return false;
  }
}

function buildCalendarLink(item: EventItem) {
  try {
    const start = new Date(`${item.date}T${item.time || "18:00"}`);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    const formatGoogleDate = (value: Date) =>
      value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

    const title = encodeURIComponent(item.title || "Evento Stracaganass");
    const details = encodeURIComponent(item.description || "");
    const location = encodeURIComponent(item.place || "");

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${formatGoogleDate(start)}/${formatGoogleDate(end)}&details=${details}&location=${location}`;
  } catch {
    return "#";
  }
}

const SPONSOR_LOGOS = [
  "/sponsors/1.png",
  "/sponsors/2.png",
  "/sponsors/3.png",
  "/sponsors/4.png",
  "/sponsors/5.png",
  "/sponsors/6.png",
  "/sponsors/7.png",
  "/sponsors/8.png",
  "/sponsors/9.png",
  "/sponsors/10.png",
  "/sponsors/11.png",
  "/sponsors/12.png",
  "/sponsors/13.png",
  "/sponsors/14.png",
  "/sponsors/15.png",
  "/sponsors/16.png",
  "/sponsors/17.png",
  "/sponsors/18.png",
  "/sponsors/19.png",
  "/sponsors/20.png",
  "/sponsors/21.png",
  "/sponsors/22.png",
  "/sponsors/23.png",
  "/sponsors/24.png",
  "/sponsors/25.png",
  "/sponsors/26.png",
  "/sponsors/27.png",
  "/sponsors/28.png",
  "/sponsors/29.png",
  "/sponsors/30.png",
  "/sponsors/31.png",
  "/sponsors/32.png",
  "/sponsors/33.png",
  "/sponsors/34.png",
  "/sponsors/35.png",
  "/sponsors/36.png",
  "/sponsors/37.png",
  "/sponsors/38.png",
];

function shuffleArray<T>(array: T[]) {
  const copy = [...array];

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
      ...options,
      signal: controller.signal,
    });

    let json: unknown = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }

    if (!response.ok) {
      const message =
        typeof json === "object" &&
        json !== null &&
        "message" in json &&
        typeof (json as { message?: unknown }).message === "string"
          ? (json as { message: string }).message
          : "Errore nella richiesta.";
      throw new Error(message);
    }

    return json as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Tempo di caricamento scaduto. Riprova.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`straca-card ${className}`}
      style={{
        background: "white",
        border: "1px solid #DCE7F4",
        borderRadius: 24,
        boxShadow: "0 5px 20px rgba(23,68,126,0.06)",
      }}
    >
      {children}
    </div>
  );
}

function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  title,
  style,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "outline" | "dark";
  title?: string;
  style?: React.CSSProperties;
}) {
  let background = "#FFD647";
  let color = "#17447E";
  let border = "none";

  if (variant === "secondary") {
    background = "#FFD647";
    color = "#17447E";
  }
  if (variant === "outline") {
    background = "white";
    color = "#17447E";
    border = "1px solid #D5E3F5";
  }
  if (variant === "dark") {
    background = "#17447E";
    color = "white";
  }

  return (
    <button
      className="straca-button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
  padding: "12px 18px",
  borderRadius: 100,
  background,
  color,
  border,
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.65 : 1,
  fontWeight: 500,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  ...style,
}}
    >
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 8 }}>
      <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      {children}
    </label>
  );
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { style, ...rest } = props;

  return (
    <input
      {...rest}
      style={{
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        minHeight: 48,
        padding: "12px 14px",
        borderRadius: 16,
        border: "1px solid #D5E3F5",
        background: "white",
        fontSize: 16,
        WebkitAppearance: "none",
        appearance: "none",
        ...style, 
      }}
    />
  );
}

function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      style={{
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        minHeight: 100,
        padding: "12px 14px",
        borderRadius: 16,
        border: "1px solid #D5E3F5",
        background: "white",
        resize: "vertical",
        fontSize: 16,
        WebkitAppearance: "none",
        appearance: "none",
      }}
    />
  );
}

const ENABLE_TOP_ALERT_BANNER = false;

const TOP_ALERT_BANNER = {
  title: (
  <>
    Diventa sostenitore!
    <br />
    Campagna sponsor 2027
  </>
),
  body: "Dietro ogni nota, ogni sorriso e ogni momento che portiamo nelle piazze ci sono anche persone, aziende e realtà che scelgono di credere in noi. Sostenere la Straca significa entrare a far parte di una storia fatta di musica, territorio, amicizia e condivisione. Vuoi esserci anche tu? Allora sappi che la campagna sostenitori 2027 è aperta. Scopri le possibilità di sostegno contattando direttamente info@stracaganass.com, oppure, visita la pagina dedicata agli sponsor sul nostro sito web. La Straca suona. Ma insieme, suoniamo più forte.",
};

const MEMBERS_MATERIAL_LINKS = {
  music: "https://drive.google.com/drive/folders/1ohzi234a0Qzh_pKy5V1i8_Mi9DaPWGU1?usp=sharing",
  media: "https://drive.google.com/drive/folders/1SZas5nl4BHFHEKYk-Jl2AgFOrTt95g-x?usp=sharing",
};




export default function StracaganassWebApp() {
  const [appScreen, setAppScreen] = useState<"home" | "agenda" | "news" | "members" | "admin" | "more">("home");
  useEffect(() => {
    const screen = new URLSearchParams(window.location.search).get("screen");
    if (screen === "home" || screen === "agenda" || screen === "news") setAppScreen(screen);
  }, []);
  useEffect(() => {
    const script=document.createElement("script");
    script.src="/christmas-countdown-2026.js";
    script.async=true;
    document.body.appendChild(script);
    return ()=>script.remove();
  }, []);
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [browserPermissionGranted, setBrowserPermissionGranted] = useState(false);
const [deviceRegistered, setDeviceRegistered] = useState(false);
const [subscriptionActive, setSubscriptionActive] = useState(false);
const [showIosHelp, setShowIosHelp] = useState(false);
  const [installPanelOpen, setInstallPanelOpen] = useState(false);
  const [notificationsPanelOpen, setNotificationsPanelOpen] = useState(false);
  const [appInstalled, setAppInstalled] = useState(false);
const [installChecked, setInstallChecked] = useState(false);
  const [showTopAlertBanner, setShowTopAlertBanner] = useState(ENABLE_TOP_ALERT_BANNER);
const [topAlertBannerOpen, setTopAlertBannerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMemberPassword, setShowMemberPassword] = useState(false);
  const [attendanceResponsesLoading, setAttendanceResponsesLoading] = useState<Record<string, boolean>>({});
  const [attendanceResponsesError, setAttendanceResponsesError] = useState<Record<string, string>>({});
  const [attendanceCategoryOpen, setAttendanceCategoryOpen] = useState<Record<string, string | null>>({});
const [attendanceShowCount, setAttendanceShowCount] = useState<Record<string, number>>({});

useEffect(() => {
  const updateLayout = () => setIsMobile(window.innerWidth < 900);
  updateLayout();
  window.addEventListener("resize", updateLayout);
  return () => window.removeEventListener("resize", updateLayout);
}, []);
  const [events, setEvents] = useState<EventItem[]>(FALLBACK_EVENTS);
  const [news, setNews] = useState<NewsItem[]>(FALLBACK_NEWS);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [hasNewEvents, setHasNewEvents] = useState(false);
const [hasNewNews, setHasNewNews] = useState(false);
const [contentReady,setContentReady]=useState(false);
const [badgeClock,setBadgeClock]=useState(0);
const unreadMemory=useRef<Record<string,{known:string[],pending:Record<string,number>}>>({});

  const [pushEnabled, setPushEnabled] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [password, setPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [membersAreaOpen, setMembersAreaOpen] = useState(false);
  const [stracaiOpen,setStracaiOpen]=useState(false);
  const [adminSection, setAdminSection] = useState<"surveys" | "events" | "news" | "push" | "stracai">("surveys");
const [memberLoggedIn, setMemberLoggedIn] = useState(false);
const [memberPassword, setMemberPassword] = useState("");
const [memberError, setMemberError] = useState("");
  const [membersSection, setMembersSection] = useState<"home" | "attendance" | "materials">("home");

const [attendanceLoadingByEvent, setAttendanceLoadingByEvent] = useState<Record<string, boolean>>({});

const [attendanceErrorByEvent, setAttendanceErrorByEvent] = useState<Record<string, string>>({});
const [attendanceMessageByEvent, setAttendanceMessageByEvent] = useState<Record<string, string>>({});

const [attendanceResponses, setAttendanceResponses] = useState<Record<string, EventResponse[]>>({});

const [attendanceResponsesOpen, setAttendanceResponsesOpen] = useState<Record<string, boolean>>({});

const [attendanceForm, setAttendanceForm] = useState<
  Record<string, { name: string; status: AttendanceStatus | "" }>
>({});

const [attendanceConfirmationByEvent, setAttendanceConfirmationByEvent] = useState<
  Record<string, { message: string } | null>
>({});
  const [loading, setLoading] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [sponsorLogos, setSponsorLogos] = useState<string[]>([]);
  const sponsorTrackRef = useRef<HTMLDivElement | null>(null);
const [sponsorScrollDistance, setSponsorScrollDistance] = useState(0);

 const pushSdk = useRef<any>(null);
 const [pushDraft,setPushDraft] = useState({title:"",message:"",destination:"home"});
 const [pushSchedule,setPushSchedule] = useState("");
 const [pushHistory,setPushHistory] = useState<Array<{id:string,title:string,message:string,queuedAt:number|null,sendAfter:number|null,completedAt:number|null,canceled:boolean,successful:number|null,failed:number|null,errored:number|null,received:number|null,converted:number|null}>>([]);
 const [historyLoading,setHistoryLoading] = useState(false);
 const [historyError,setHistoryError] = useState("");
 const [historyLoaded,setHistoryLoaded] = useState(false);
 const loadPushHistory = async () => {
   setHistoryLoading(true);setHistoryError("");
   try {const result=await apiFetch<{items:typeof pushHistory}>("/api/admin/notifications");setPushHistory(result.items);setHistoryLoaded(true);}
   catch(e){setHistoryError(e instanceof Error?e.message:"Storico non disponibile.");}
   finally{setHistoryLoading(false);}
 };
 const pushDateLabel=(v:number|null)=>v&&v>0?new Date(v*1000).toLocaleString("it-CH",{timeZone:"Europe/Zurich"}):"—";
 const [pushSending,setPushSending] = useState(false);
 const [pushResult,setPushResult] = useState("");
 const pushLock = useRef(false);
 const pushAttempt = useRef<{payload:string,id:string}|null>(null);
 const sendPush = async (audience:"test"|"all") => {
   if(pushLock.current || !admin) return;
   const title=pushDraft.title.trim(), message=pushDraft.message.trim();
   if(!title || !message || title.length>80 || message.length>240) {setPushResult("Inserisci titolo e messaggio validi.");return;}
   const subscriptionId=pushSdk.current?.User?.PushSubscription?.id;
   if(audience==="test" && (!subscriptionId || !refreshPushStatus())) {setPushResult("Attiva prima le notifiche su questo dispositivo.");return;}
   let sendAfter:string|undefined;
   if(pushSchedule){
     const dt=new Date(pushSchedule);
     if(!Number.isFinite(dt.getTime())||dt.getTime()<Date.now()+60000||dt.getTime()>Date.now()+30*86400000){setPushResult("Scegli una data futura tra 1 minuto e 30 giorni.");return;}
     sendAfter=dt.toISOString();
   }
   const when=sendAfter?" il "+new Date(sendAfter).toLocaleString("it-CH",{timeZone:"Europe/Zurich"})+" (ora svizzera)":" subito";
   if(!window.confirm(audience==="all"?"Inviare la notifica a tutti gli iscritti"+when+"?":"Inviare una prova solo a questo dispositivo"+when+"?")) return;
   if(audience==="all" && !window.confirm("CONFERMA DEFINITIVA: la notifica sarà inviata a tutti gli iscritti.")) return;
   const payload=JSON.stringify({title,message,destination:pushDraft.destination,audience,...(audience==="test"?{subscriptionId}:{}),confirmed:true,...(sendAfter?{sendAfter}:{})});
   if(pushAttempt.current?.payload!==payload) pushAttempt.current={payload,id:crypto.randomUUID()};
   const requestId=pushAttempt.current.id;
   pushLock.current=true;setPushSending(true);setPushResult("");
   try {
     const result=await apiFetch<{ok:true,id:string}>("/api/admin/notifications",{method:"POST",body:JSON.stringify({...JSON.parse(payload),requestId})});
     setPushResult((sendAfter?"Programmazione accettata da OneSignal. ID: ":"Invio accettato da OneSignal. ID: ")+result.id+" (consegna non ancora verificata).");
     if(audience==="all"){setPushDraft({title:"",message:"",destination:"home"});setPushSchedule("");}
     if(historyLoaded) void loadPushHistory();
   } catch(e) {setPushResult(e instanceof Error?e.message:"Invio non confermato. Controlla OneSignal.");}
   finally {pushLock.current=false;setPushSending(false);}
 };

 const refreshPushStatus = () => {
   const allowed = typeof Notification !== "undefined" && Notification.permission === "granted";
   let registered = false, subscribed = false;
   try {
     const sub = pushSdk.current?.User?.PushSubscription;
     registered = Boolean(sub?.id);
     subscribed = sub?.optedIn === true;
   } catch {}
   setBrowserPermissionGranted(allowed);
   setDeviceRegistered(registered);
   setSubscriptionActive(subscribed);
   const active = allowed && registered && subscribed;
   setPushEnabled(active);
   try {
     if (active) localStorage.setItem("stracapp_push_enabled","true");
     else localStorage.removeItem("stracapp_push_enabled");
   } catch {}
   return active;
 };
 useEffect(() => {
   let mounted = true;
   const sync = () => { if (mounted) refreshPushStatus(); };
   const w = window as any;
   w.OneSignalDeferred = w.OneSignalDeferred || [];
   w.OneSignalDeferred.push(async (sdk: any) => {
     if (!mounted) return;
     pushSdk.current = sdk;
     sdk.User?.PushSubscription?.addEventListener("change",sync);
     sdk.Notifications?.addEventListener("permissionChange",sync);
     sync();
   });
   const timer = window.setInterval(sync,5000);
   window.addEventListener("focus",sync);
   return () => {
     mounted=false;
     window.clearInterval(timer);
     window.removeEventListener("focus",sync);
     pushSdk.current?.User?.PushSubscription?.removeEventListener("change",sync);
     pushSdk.current?.Notifications?.removeEventListener("permissionChange",sync);
   };
 }, []);

  const [eventForm, setEventForm] = useState({
  title: "",
  date: "",
  time: "",
  place: "",
  description: "",
  food_info: "",
  music_info: "",
  end_time_info: "",
  extra_info: "",
  visible: false,
});

const [editingEventId, setEditingEventId] = useState<string | null>(null);

const [editEventForm, setEditEventForm] = useState({
  title: "",
  date: "",
  time: "",
  place: "",
  description: "",
  food_info: "",
  music_info: "",
  end_time_info: "",
  extra_info: "",
  visible: false,
});
  
  const [newsForm, setNewsForm] = useState({
    title: "",
    date: "",
    body: "",
  });

const isIos =
  typeof window !== "undefined" &&
  /iphone|ipad|ipod/i.test(window.navigator.userAgent);

const isAndroid =
  typeof window !== "undefined" &&
  /android/i.test(window.navigator.userAgent);
  
  const loadData = async () => {
    try {
      setError("");
      setBootLoading(true);

      const [configData, eventsData, newsData] = await Promise.all([
        apiFetch<Config>("/api/public/config"),
        apiFetch<EventItem[]>("/api/events"),
        apiFetch<NewsItem[]>("/api/news"),
      ]);

      setConfig(configData);
      setEvents(eventsData);
      setNews(newsData);
      setContentReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore caricamento dati.");
    } finally {
      setBootLoading(false);
    }
  };

  useEffect(() => {
  void loadData();

  const interval = window.setInterval(() => {
    void loadData();
  }, 300000);

  const resume=()=>{if(document.visibilityState==="visible"){void loadData();setBadgeClock(Date.now());}};
  document.addEventListener("visibilitychange",resume);
  return () => {window.clearInterval(interval);document.removeEventListener("visibilitychange",resume);};
}, []);

useEffect(() => {
  const timer=window.setInterval(()=>setBadgeClock(Date.now()),60000);
  return ()=>window.clearInterval(timer);
}, []);

useEffect(() => {
  setSponsorLogos(shuffleArray(SPONSOR_LOGOS));
}, []);

  useEffect(() => {
  const updateSponsorScrollDistance = () => {
    const track = sponsorTrackRef.current;
    if (!track) return;

    setSponsorScrollDistance(track.scrollWidth / 2);
  };

  updateSponsorScrollDistance();

  window.addEventListener("resize", updateSponsorScrollDistance);

  return () => {
    window.removeEventListener("resize", updateSponsorScrollDistance);
  };
}, [sponsorLogos, isMobile, appScreen]);
  
  useEffect(() => {
  if (typeof window === "undefined") return;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true;

  setAppInstalled(isStandalone);
  setInstallChecked(true);
}, []);
  
useEffect(() => {
  const handler = (e: any) => {
    e.preventDefault();
    setDeferredPrompt(e);
  };

  window.addEventListener("beforeinstallprompt", handler as EventListener);

  return () => {
    window.removeEventListener("beforeinstallprompt", handler as EventListener);
  };
}, []);
  
  const upcomingEvents = useMemo(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return events
    .filter((item) => (item.visible ?? true))
    .filter((item) => new Date(`${item.date}T${item.time || "00:00"}`) >= today)
    .sort(
      (a, b) =>
        +new Date(`${a.date}T${a.time || "00:00"}`) -
        +new Date(`${b.date}T${b.time || "00:00"}`)
    );
}, [events]);

const adminUpcomingEvents = useMemo(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return events
    .filter((item) => new Date(`${item.date}T${item.time || "00:00"}`) >= today)
    .sort(
      (a, b) =>
        +new Date(`${a.date}T${a.time || "00:00"}`) -
        +new Date(`${b.date}T${b.time || "00:00"}`)
    );
}, [events]);
  
useEffect(() => {
  if (!admin) return;
  if (adminSection !== "surveys") return;
  if (!adminUpcomingEvents.length) return;

  void loadAllAdminAttendance();
}, [admin, adminSection, adminUpcomingEvents]);

// ❌ PRELOAD RIMOSSO: caricamento risposte solo on-demand
  
  const visibleEvents = showAllEvents ? upcomingEvents : upcomingEvents.slice(0, 5);

  const displayedEvents = admin
  ? (showAllEvents ? adminUpcomingEvents : adminUpcomingEvents.slice(0, 5))
  : visibleEvents;

useEffect(() => {
  setShowTopAlertBanner(ENABLE_TOP_ALERT_BANNER);
  setTopAlertBannerOpen(false);
}, []);

useEffect(()=>{
  if(!contentReady || bootLoading) return;
  const now=Date.now(), ttl=7*86400000;
  const sync=(section:"agenda"|"news",items:Array<{id:string,created_at?:string}>)=>{
    const key="stracapp_unread_v1_"+section;
    let old=unreadMemory.current[key];
    try {
      const raw=localStorage.getItem(key);
      if(raw){
        const saved=JSON.parse(raw);
        if(Array.isArray(saved.known)&&saved.pending&&typeof saved.pending==="object")old=saved;
      }
    } catch {}
    const known=new Set(old?.known||[]);
    const ids=new Set(items.map(item=>item.id));
    const pending:Record<string,number>=Object.create(null);
    for(const [id,expires] of Object.entries(old?.pending||{})){
      if(ids.has(id)&&typeof expires==="number"&&expires>now)pending[id]=expires;
    }
    for(const item of items){
      if(known.has(item.id))continue;
      const created=Date.parse(item.created_at||"");
      // New publications use their creation time. An older event becoming public
      // is recognized when this browser first observes the visibility change.
      if(Number.isFinite(created)&&created>now-ttl&&created<=now){
        pending[item.id]=created+ttl;
      }else if(old && section==="agenda"){
        pending[item.id]=now+ttl;
      }else if(old && !Number.isFinite(created)){
        pending[item.id]=now+ttl;
      }
    }
    if(appScreen===section)for(const id of Object.keys(pending))delete pending[id];
    const next={known:[...ids],pending};
    unreadMemory.current[key]=next;
    try{localStorage.setItem(key,JSON.stringify(next));}catch{}
    return Object.keys(pending).length>0;
  };
  setHasNewEvents(sync("agenda",upcomingEvents));
  setHasNewNews(sync("news",news));
},[contentReady,bootLoading,upcomingEvents,news,appScreen,badgeClock]);

const todayBirthdays = useMemo(() => getTodayBirthdays(), []);
  
const handleInstallClick = async () => {
  setInstallPanelOpen(true);

  if (isIos) {
    setShowIosHelp(true);
    return;
  }

  if (!deferredPrompt) {
    alert("Installazione non disponibile su questo dispositivo in questo momento.");
    return;
  }

  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  setDeferredPrompt(null);
};
  
const enableNotifications = async () => {
  if (!pushSdk.current) { alert("Servizio notifiche non ancora disponibile. Riapri l’app e riprova."); return; }
  setLoading(true);
  try {
    await pushSdk.current.User.PushSubscription.optIn();
    const active = refreshPushStatus();
    alert(active ? "Notifiche attivate correttamente." : "Attivazione non ancora confermata. Controlla i permessi del dispositivo e premi Verifica.");
  } catch { alert("Impossibile attivare le notifiche. Controlla i permessi del dispositivo."); }
  finally {setLoading(false);}
};
const disableNotifications = async () => {
  if(!pushSdk.current) return;
  setLoading(true);
  try { await pushSdk.current.User.PushSubscription.optOut(); refreshPushStatus(); }
  catch {alert("Disattivazione non riuscita.");}
  finally {setLoading(false);}
};


const loginMembersArea = () => {
  if (memberPassword === "straca123") {
    setMemberLoggedIn(true);
    setMembersAreaOpen(true);
    setMembersSection("home");
    setMemberPassword("");
    setMemberError("");
    return;
  }

  setMemberLoggedIn(false);
  setMemberError("Password soci non corretta.");
};

const logoutMembersArea = () => {
  setMemberLoggedIn(false);
  setMembersAreaOpen(false);
  setMembersSection("home");

  setMemberPassword("");
  setMemberError("");

  // reset presenze
  setAttendanceResponses({});
  setAttendanceResponsesOpen({});
  setAttendanceForm({});
  setAttendanceErrorByEvent({});
setAttendanceMessageByEvent({});
setAttendanceConfirmationByEvent({});
};
  
const login = async () => {
    setLoading(true);
    try {
      await apiFetch<{ ok: true; admin: true }>("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setAdmin(true);
setAdminPanelOpen(true);
      setAdminSection("surveys");
setPassword("");
setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Accesso non riuscito.");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
  setLoading(true);
  try {
    await apiFetch<{ ok: true }>("/api/admin/logout", { method: "POST" });
    setAdmin(false);
    setAdminPanelOpen(false);
    setAdminSection("surveys");
  } catch {
    setAdmin(false);
    setAdminPanelOpen(false);
  } finally {
    setLoading(false);
  }
};

  const addEvent = async () => {
    if (!eventForm.title || !eventForm.date) {
      alert("Inserisci almeno titolo e data.");
      return;
    }

    setLoading(true);
    try {
      const created = await apiFetch<EventItem>("/api/events", {
        method: "POST",
        body: JSON.stringify(eventForm),
      });

      setEvents((prev) => [...prev, created].sort((a, b) => +new Date(a.date) - +new Date(b.date)));
      setEventForm({
  title: "",
  date: "",
  time: "",
  place: "",
  description: "",
  food_info: "",
  music_info: "",
  end_time_info: "",
  extra_info: "",
  visible: false,
});
    } catch (err) {
      alert(err instanceof Error ? err.message : "Errore creazione evento.");
    } finally {
      setLoading(false);
    }
  };

  const addNews = async () => {
    if (!newsForm.title || !newsForm.date) {
      alert("Inserisci almeno titolo e data.");
      return;
    }

    setLoading(true);
    try {
      const created = await apiFetch<NewsItem>("/api/news", {
        method: "POST",
        body: JSON.stringify(newsForm),
      });

      setNews((prev) => [...prev, created].sort((a, b) => +new Date(b.date) - +new Date(a.date)));
      setNewsForm({ title: "", date: "", body: "" });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Errore creazione notizia.");
    } finally {
      setLoading(false);
    }
  };

  const deleteEvent = async (id: string) => {
    setDeletingId(id);
    try {
      await apiFetch<{ ok: true }>(`/api/events/${id}`, { method: "DELETE" });
      setEvents((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Errore eliminazione evento.");
    } finally {
      setDeletingId("");
    }
  };

const startEditEvent = (event: EventItem) => {
  setEditingEventId(event.id);
  setEditEventForm({
    title: event.title || "",
    date: event.date || "",
    time: event.time || "",
    place: event.place || "",
    description: event.description || "",
    food_info: event.food_info || "",
    music_info: event.music_info || "",
    end_time_info: event.end_time_info || "",
    extra_info: event.extra_info || "",
    visible: event.visible ?? true,
  });
};

const cancelEditEvent = () => {
  setEditingEventId(null);
  setEditEventForm({
    title: "",
    date: "",
    time: "",
    place: "",
    description: "",
    food_info: "",
    music_info: "",
    end_time_info: "",
    extra_info: "",
    visible: false,
  });
};

const saveEventEdit = async () => {
  if (!editingEventId) return;

  if (!editEventForm.title || !editEventForm.date) {
    alert("Inserisci almeno titolo e data.");
    return;
  }

  setLoading(true);

  try {
    const updated = await apiFetch<EventItem>(`/api/events/${editingEventId}`, {
      method: "PATCH",
      body: JSON.stringify(editEventForm),
    });

    setEvents((prev) =>
      prev
        .map((item) => (item.id === editingEventId ? updated : item))
        .sort(
          (a, b) =>
            +new Date(`${a.date}T${a.time || "00:00"}`) -
            +new Date(`${b.date}T${b.time || "00:00"}`)
        )
    );

    cancelEditEvent();
    alert("Evento aggiornato correttamente.");
  } catch (err) {
    alert(err instanceof Error ? err.message : "Errore aggiornamento evento.");
  } finally {
    setLoading(false);
  }
};

const toggleEventVisibility = async (event: EventItem) => {
  const nextVisible = !(event.visible ?? true);

  try {
    await apiFetch(`/api/events/${event.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: event.title || "",
        date: event.date || "",
        time: event.time || "",
        place: event.place || "",
        description: event.description || "",
        food_info: event.food_info || "",
        music_info: event.music_info || "",
        end_time_info: event.end_time_info || "",
        extra_info: event.extra_info || "",
        visible: nextVisible,
      }),
    });

    setEvents((prev) =>
      prev.map((item) =>
        item.id === event.id ? { ...item, visible: nextVisible } : item
      )
    );
  } catch (err) {
    alert(
      err instanceof Error
        ? err.message
        : "Errore aggiornamento visibilità evento."
    );
  }
};

const deleteNews = async (id: string) => {
  setDeletingId(id);
  try {
    await apiFetch<{ ok: true }>(`/api/news/${id}`, { method: "DELETE" });
    setNews((prev) => prev.filter((item) => item.id !== id));
  } catch (err) {
    alert(err instanceof Error ? err.message : "Errore eliminazione notizia.");
  } finally {
    setDeletingId("");
  }
};

const getAttendanceFormValue = (eventId: string) => {
  return attendanceForm[eventId] || {
    name: "",
    status: "",
  };
};

const updateAttendanceForm = (
  eventId: string,
  patch: Partial<{ name: string; status: AttendanceStatus | "" }>
) => {
  setAttendanceForm((prev) => ({
    ...prev,
    [eventId]: {
      name: prev[eventId]?.name || "",
      status: prev[eventId]?.status || "",
      ...patch,
    },
  }));
};

const loadEventResponses = async (eventId: string) => {
  setAttendanceResponsesLoading((prev) => ({
    ...prev,
    [eventId]: true,
  }));

  setAttendanceResponsesError((prev) => ({
    ...prev,
    [eventId]: "",
  }));

  try {
    const responses = await apiFetch<EventResponse[]>(
      `/api/event-responses?eventId=${encodeURIComponent(eventId)}`
    );

    setAttendanceResponses((prev) => ({
      ...prev,
      [eventId]: responses,
    }));
  } catch (err) {
    console.error("Errore caricamento risposte:", err);

    setAttendanceResponsesError((prev) => ({
      ...prev,
      [eventId]:
        err instanceof Error
          ? err.message
          : "Errore caricamento risposte.",
    }));
  } finally {
    setAttendanceResponsesLoading((prev) => ({
      ...prev,
      [eventId]: false,
    }));
  }
};
const toggleAttendanceResponses = async (eventId: string) => {
  if (attendanceResponsesLoading[eventId]) return;

  const willOpen = !attendanceResponsesOpen[eventId];

  setAttendanceResponsesOpen((prev) => {
    const next: Record<string, boolean> = {};

    Object.keys(prev).forEach((key) => {
      next[key] = false;
    });

    next[eventId] = willOpen;
    return next;
  });

  if (!willOpen) return;

  const alreadyLoaded = Array.isArray(attendanceResponses[eventId]);
  if (alreadyLoaded) return;

  await loadEventResponses(eventId);
};
  
const sendAttendance = async (eventId: string, forceUpdate = false) => {
  const form = attendanceForm[eventId];

  if (!form?.name?.trim()) {
    setAttendanceErrorByEvent((prev) => ({
      ...prev,
      [eventId]: "Inserisci il nome socio.",
    }));
    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "",
    }));
    return null;
  }

  if (!form?.status) {
    setAttendanceErrorByEvent((prev) => ({
      ...prev,
      [eventId]: "Seleziona una risposta.",
    }));
    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "",
    }));
    return null;
  }

  return await apiFetch<{
    ok: true;
    response?: EventResponse;
    requiresConfirmation?: boolean;
    message?: string;
  }>("/api/event-responses", {
    method: "POST",
    body: JSON.stringify({
      eventId,
      name: form.name.trim(),
      status: form.status,
      note: "",
      forceUpdate,
    }),
  });
};

const submitAttendance = async (eventId: string) => {
  setAttendanceLoadingByEvent((prev) => ({ ...prev, [eventId]: true }));

  setAttendanceErrorByEvent((prev) => ({
    ...prev,
    [eventId]: "",
  }));

  setAttendanceMessageByEvent((prev) => ({
    ...prev,
    [eventId]: "",
  }));

  setAttendanceConfirmationByEvent((prev) => ({
    ...prev,
    [eventId]: null,
  }));

  try {
    const result = await sendAttendance(eventId, false);

    if (!result) return;

    if (result.requiresConfirmation) {
      setAttendanceConfirmationByEvent((prev) => ({
        ...prev,
        [eventId]: {
          message:
            result.message ||
            "Questo nome è già presente per l’evento.\nSe sei la stessa persona, la risposta verrà aggiornata con l’attuale scelta.\nSe invece sei un’altra persona, inserisci l’iniziale del cognome per salvare la tua risposta.",
        },
      }));
      return;
    }

    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "Risposta salvata correttamente.",
    }));

    await loadEventResponses(eventId);
  } catch (err) {
    setAttendanceErrorByEvent((prev) => ({
      ...prev,
      [eventId]:
        err instanceof Error
          ? err.message
          : "Errore durante il salvataggio della risposta.",
    }));

    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "",
    }));
  } finally {
    setAttendanceLoadingByEvent((prev) => ({ ...prev, [eventId]: false }));
  }
};

const confirmAttendanceUpdate = async (eventId: string) => {
  setAttendanceLoadingByEvent((prev) => ({ ...prev, [eventId]: true }));

  setAttendanceErrorByEvent((prev) => ({
    ...prev,
    [eventId]: "",
  }));

  setAttendanceMessageByEvent((prev) => ({
    ...prev,
    [eventId]: "",
  }));

  try {
    const result = await sendAttendance(eventId, true);

    if (!result) return;

    setAttendanceConfirmationByEvent((prev) => ({
      ...prev,
      [eventId]: null,
    }));

    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "Risposta aggiornata correttamente.",
    }));

    await loadEventResponses(eventId);
  } catch (err) {
    setAttendanceErrorByEvent((prev) => ({
      ...prev,
      [eventId]:
        err instanceof Error
          ? err.message
          : "Errore durante l’aggiornamento della risposta.",
    }));

    setAttendanceMessageByEvent((prev) => ({
      ...prev,
      [eventId]: "",
    }));
  } finally {
    setAttendanceLoadingByEvent((prev) => ({ ...prev, [eventId]: false }));
  }
};

const cancelAttendanceConfirmation = (eventId: string) => {
  setAttendanceConfirmationByEvent((prev) => ({
    ...prev,
    [eventId]: null,
  }));

  setAttendanceMessageByEvent((prev) => ({
    ...prev,
    [eventId]: "",
  }));
};

const getAttendanceStatusStyles = (
  status: AttendanceStatus,
  active: boolean
): React.CSSProperties => {
  if (status === "present") {
    return {
      background: active ? "#16a34a" : "#f0fdf4",
      color: active ? "white" : "#166534",
      border: active ? "1px solid #16a34a" : "1px solid #86efac",
    };
  }

  if (status === "absent") {
    return {
      background: active ? "#C92736" : "#fef2f2",
      color: active ? "white" : "#991b1b",
      border: active ? "1px solid #C92736" : "1px solid #fca5a5",
    };
  }

  return {
    background: active ? "#eab308" : "#fefce8",
    color: active ? "#17447E" : "#a16207",
    border: active ? "1px solid #eab308" : "1px solid #fde68a",
  };
};

const getAdminEventResponses = (eventId: string) => {
  return attendanceResponses[eventId] || [];
};

const getAdminEventCounts = (eventId: string) => {
  const responses = getAdminEventResponses(eventId);

  return {
    present: responses.filter((response) => response.status === "present").length,
    absent: responses.filter((response) => response.status === "absent").length,
    maybe: responses.filter((response) => response.status === "maybe").length,
    total: responses.length,
  };
};

const loadAllAdminAttendance = async () => {
  if (!adminUpcomingEvents.length) return;

  await Promise.all(
    adminUpcomingEvents.map((event) => loadEventResponses(event.id))
  );
};
  
const getAttendanceStatusLabel = (status: AttendanceStatus) => {
  if (status === "present") return "Presenti";
  if (status === "absent") return "Assenti";
  return "Forse";
};

const getGroupedAttendanceResponses = (responses: EventResponse[]) => {
  const grouped = {
    present: [] as EventResponse[],
    absent: [] as EventResponse[],
    maybe: [] as EventResponse[],
  };

  for (const response of responses) {
    if (response.status === "present") grouped.present.push(response);
    else if (response.status === "absent") grouped.absent.push(response);
    else grouped.maybe.push(response);
  }

  return grouped;
};

const buildWhatsAppEventText = (event: EventItem) => {
  const lines = [
    `🟢 ${event.title}`,
    "",
    "Ecco le informazioni utili:",
    `- 📆 ${formatDate(event.date)}`,
    `- 📍 ${event.place?.trim() ? event.place.trim() : "Da definire"}`,
    `- 🕰️ Ritrovo ${event.time?.trim() ? event.time.trim() : "orario da definire"} in loco`,
  ];

  if (event.food_info?.trim()) {
    lines.push(`- 🍗 ${event.food_info.trim()}`);
  }

  if (event.music_info?.trim()) {
    lines.push(`- 🎶 ${event.music_info.trim()}`);
  }

  if (event.end_time_info?.trim()) {
    lines.push(`- 🔚 termine ore ${event.end_time_info.trim()}`);
  }

  if (event.extra_info?.trim()) {
    lines.push("");
    lines.push(`ℹ️ ${event.extra_info.trim()}`);
  }

  return lines.join("\n");
};

const copyWhatsAppEventText = async (event: EventItem) => {
  try {
    const text = buildWhatsAppEventText(event);
    await navigator.clipboard.writeText(text);
    alert("Testo WhatsApp copiato.");
  } catch {
    alert("Impossibile copiare il testo WhatsApp.");
  }
};
  
  const navigateApp = (screen: typeof appScreen) => {
    setAppScreen(screen);
    if (screen === "members") setMembersAreaOpen(true);
    if (screen === "admin") setAdminPanelOpen(true);
    if (screen === "agenda") setShowAllEvents(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const nextEvent = upcomingEvents[0];
  const navigation = [
    { key: "home", label: "Home", Icon: Home },
    { key: "agenda", label: "Agenda", Icon: Calendar },
    { key: "news", label: "News", Icon: Newspaper },
    { key: "members", label: "Soci", Icon: UserRound },
    { key: "more", label: "Altro", Icon: Menu },
  ] as const;
  return (
    <main className="straca-app straca-v3">
      <header className="v3-header">
        <button type="button" className="v3-brand" onClick={() => navigateApp("home")}>
          <img src="/logo-stracaganass.png" alt="" />
          <span><strong>StracAPP</strong><small>STRACAGANASS · DAL 1981</small></span>
        </button>
        <div style={{display:"flex",gap:6,alignItems:"center",flexShrink:0}}><button type="button" className="v3-icon-button stracai-launch" aria-label="StracAI" title="StracAI" onClick={()=>setStracaiOpen(true)}><Bot size={21}/></button><button type="button" className="v3-icon-button" aria-label="Notifiche" onClick={() => { setNotificationsPanelOpen(true); navigateApp("more"); }}><Bell size={21} /></button></div>
      </header>
            {error ? (
        <div style={{ marginTop: 16, color: "#C92736", background: "#fef2f2", border: "1px solid #fecaca", padding: 14, borderRadius: 16 }}>
          {error}
        </div>
      ) : null}
      <div className="v3-screen" hidden={appScreen !== "home"}>
        {ENABLE_TOP_ALERT_BANNER && showTopAlertBanner && (
  <div
    style={{
      marginBottom: 24,
      background: "#C92736",
      color: "white",
      borderRadius: 24,
      padding: isMobile ? 14 : 16,
      boxShadow: "0 10px 30px rgba(15,23,42,0.10)",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flex: 1 }}>
        <div
          style={{
            background: "rgba(255,255,255,0.16)",
            border: "1px solid rgba(255,255,255,0.25)",
            borderRadius: 16,
            padding: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flex: "0 0 auto",
          }}
        >
          <Info size={18} color="white" />
        </div>

        <div style={{ flex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <button
              onClick={() => setTopAlertBannerOpen((value) => !value)}
              style={{
                background: "transparent",
                border: "none",
                color: "white",
                padding: 0,
                margin: 0,
                cursor: "pointer",
                textAlign: "left",
                flex: 1,
              }}
            >
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 500,
                  lineHeight: 1.2,
                }}
              >
                {TOP_ALERT_BANNER.title}
              </div>
            </button>

            <button
              onClick={() => setTopAlertBannerOpen((value) => !value)}
              style={{
                background: "transparent",
                border: "none",
                color: "white",
                cursor: "pointer",
                padding: 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {topAlertBannerOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            <button
              onClick={() => setShowTopAlertBanner(false)}
              style={{
                background: "transparent",
                border: "none",
                color: "white",
                cursor: "pointer",
                padding: 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ×
            </button>
          </div>

          {topAlertBannerOpen && (
            <div
              style={{
                marginTop: 10,
                fontSize: 14,
                lineHeight: 1.5,
                color: "rgba(255,255,255,0.95)",
              }}
            >
              {TOP_ALERT_BANNER.body}
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
)}
        <div className="v3-intro">
          <span>LA GUGGEN SIMPATICA</span>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginTop:5}}>
            <h1 style={{margin:0,fontSize:"clamp(20px,6vw,38px)",minWidth:0}}>La Straca, in tasca.</h1>
            <div aria-label="Seguici sui social" style={{display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
              {([{id:"instagram",label:"Instagram",Icon:Instagram},{id:"facebook",label:"Facebook",Icon:Facebook}] as const).map(({id,label,Icon}) => {
                const link = config.links.find(item => item.id === id);
                return link ? <a key={id} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:34,height:34,flex:"0 0 34px",borderRadius:9,background:"#EAF3FF",color:"#17447E",textDecoration:"none"}}><Icon size={18} strokeWidth={1.8}/></a> : null;
              })}
            </div>
          </div>
        </div>
        <div id="straca-christmas-countdown" hidden />
        {todayBirthdays.length > 0 ? (
  <Card>
    <div style={{ padding: isMobile ? 16 : 24 }}>
      <div
        style={{
          width: "100%",
          background: "transparent",
          border: "none",
          padding: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          textAlign: "left",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              background: "white",
              border: "1px solid #fde68a",
              borderRadius: 16,
              padding: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PartyPopper size={18} color="#d97706" />
          </div>

          <div>
            <div style={{ fontWeight: 500, color: "#17447E" }}>
              {todayBirthdays.length === 1
                ? `Buon compleanno ${todayBirthdays[0].name}!`
                : `Buon compleanno ${todayBirthdays
                    .map((item) => item.name)
                    .join(", ")}!`}
            </div>

            <div style={{ color: "#64748b", fontSize: 14 }}>
              Tantissimi auguri dalla Straca
            </div>
          </div>
        </div>
      </div>
    </div>
  </Card>
) : null}
        <div className="v3-next">
          <div className="v3-kicker">{nextEvent && isToday(nextEvent.date) ? "OGGI" : "PROSSIMO APPUNTAMENTO"}</div>
          {bootLoading ? <p>Caricamento eventi...</p> : nextEvent ? <>
            <h2>{nextEvent.title}</h2>
            <div className="v3-meta"><Calendar size={17} /><span>{formatDate(nextEvent.date)}{nextEvent.time ? " · " + nextEvent.time : ""}</span></div>
            <div className="v3-meta"><MapPin size={17} /><span>{nextEvent.place || "Da confermare"}</span></div>
            {nextEvent.description && <p>{nextEvent.description}</p>}
            <div className="v3-actions">
              {nextEvent.place && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nextEvent.place)}`} target="_blank" rel="noreferrer"><MapPin size={16} /> Mappa</a>}
              <a href={buildCalendarLink(nextEvent)} target="_blank" rel="noreferrer"><Calendar size={16} /> Calendario</a>
            </div>
          </> : <p>Nessun evento disponibile.</p>}
        </div>
        <div className="v3-section-title"><h2>Prossime uscite</h2><button type="button" onClick={() => navigateApp("agenda")}>Tutte <ChevronRight size={16}/></button></div>
        <div className="v3-list">
          {upcomingEvents.slice(1,4).map(item => <button type="button" className="v3-list-row" key={item.id} onClick={() => navigateApp("agenda")}><span className="v3-date-chip"><strong>{item.date.slice(8,10)}</strong><small>{new Intl.DateTimeFormat("it-CH",{month:"short",timeZone:"UTC"}).format(new Date(item.date+"T12:00:00Z")).toUpperCase()}</small></span><span className="v3-row-text"><strong>{item.title}</strong><small>{item.place || "Da confermare"}</small></span><ChevronRight size={18}/></button>)}
          {!bootLoading && upcomingEvents.length <= 1 && <p className="v3-muted">Nessun altro appuntamento in programma.</p>}
        </div>
        <div className="v3-section-title"><h2>Info alert</h2><button type="button" onClick={() => navigateApp("news")}>Tutte <ChevronRight size={16}/></button></div>
        {news.length ? <button type="button" className="v3-list-row v3-news-preview" onClick={() => navigateApp("news")}><Newspaper size={22}/><span className="v3-row-text"><strong>{news[0].title}</strong><small>{formatDate(news[0].date)}</small></span><ChevronRight size={18}/></button> : <p className="v3-muted">Nessuna news disponibile.</p>}
        <div className="v3-section-title"><h2>Chi ci sostiene</h2></div>
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
  <div style={{ marginTop: 24 }}>
    <Card>
      <div
        style={{
          padding: isMobile ? 12 : 16,
          overflow: "hidden",
          borderRadius: 24,
          background: "white",
        }}
      >
        {sponsorScrollDistance > 0 ? (
          <motion.div
            ref={sponsorTrackRef}
            animate={{ x: [0, -sponsorScrollDistance] }}
            transition={{
              ease: "linear",
              duration: 35,
              repeat: Infinity,
            }}
            style={{
              display: "flex",
              width: "max-content",
              alignItems: "center",
              gap: isMobile ? 14 : 18,
              willChange: "transform",
            }}
          >
            {[...sponsorLogos, ...sponsorLogos].map((logo, index) => (
              <div
                key={`${logo}-${index}`}
                style={{
                  flex: "0 0 auto",
                  height: isMobile ? 44 : 54,
                  width: isMobile ? 90 : 130,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 14,
                  background: "white",
                  padding: 6,
                }}
              >
                <img
                  src={logo}
                  alt="Sponsor"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              </div>
            ))}
          </motion.div>
        ) : (
          <div
            ref={sponsorTrackRef}
            style={{
              display: "flex",
              width: "max-content",
              alignItems: "center",
              gap: isMobile ? 14 : 18,
            }}
          >
            {[...sponsorLogos, ...sponsorLogos].map((logo, index) => (
              <div
                key={`${logo}-${index}`}
                style={{
                  flex: "0 0 auto",
                  height: isMobile ? 44 : 54,
                  width: isMobile ? 90 : 130,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 14,
                  background: "white",
                  padding: 6,
                }}
              >
                <img
                  src={logo}
                  alt="Sponsor"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  </div>
</motion.section>
      </div>
      <div className="v3-screen" hidden={appScreen !== "agenda"}>          <section
  style={{
    background: "#EAF3FF",
    border: "1px solid #DCE7F4",
    borderRadius: 24,
    padding: isMobile ? 16 : 20,
  }}
>
            <div style={{ marginBottom: 12 }}>
              <div>
  <h2
  style={{
    margin: 0,
    fontSize: 32,
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#17447E",
  }}
>
  <ChevronRight size={22} color="#17447E" />
  Eventi

</h2>
</div>
            
            </div>

            <div
  style={{
    display: "grid",
    gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
    gap: 16,
  }}
>
              {bootLoading ? (
  <div>Caricamento eventi...</div>
) : displayedEvents.length ? (
  displayedEvents.map((item, index) => {
    const eventIsToday = isToday(item.date);

    return (
      <Card key={item.id}>
        <div
          style={{
            padding: isMobile ? 14 : 20,
            display: "grid",
            gap: 10,
            border: displayedEvents[0]?.id === item.id ? "2px solid #FFD647" : "none",
borderRadius: 20,
background: displayedEvents[0]?.id === item.id ? "#FFF5CE" : "white",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <div
                  style={{
                    fontSize: 12,
                    textTransform: "uppercase",
                    color: "#17447E",
                    fontWeight: 500,
                  }}
                >
                  Evento
                </div>

                {displayedEvents[0]?.id === item.id ? (
  <span
    style={{
      fontSize: 11,
      fontWeight: 500,
      color: "#17447E",
      background: "#EAF3FF",
      borderRadius: 999,
      padding: "4px 8px",
    }}
  >
    NEXT
  </span>
) : null}

                {displayedEvents[0]?.id === item.id &&
getEventCountdown(item.date, item.time) &&
getEventCountdown(item.date, item.time)?.toLowerCase() !== "oggi" ? (
  <span
    style={{
      fontSize: 11,
      fontWeight: 500,
      color: "#17447E",
      background: "#EAF3FF",
      borderRadius: 999,
      padding: "4px 8px",
    }}
  >
    {getEventCountdown(item.date, item.time)}
  </span>
) : null}

                {eventIsToday ? (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 500,
                      color: "#C92736",
                      background: "#fee2e2",
                      borderRadius: 999,
                      padding: "4px 8px",
                    }}
                  >
                    OGGI
                  </span>
                ) : null}
              </div>

              <div style={{ fontSize: isMobile ? 19 : 22, fontWeight: 600 }}>{item.title}</div>
            </div>

            {item.time ? (
              <div
                style={{
                  background: "#FFF5CE",
                  color: "#92400e",
                  borderRadius: 999,
                  padding: "6px 10px",
                  height: "fit-content",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {item.time}
              </div>
            ) : null}
          </div>

          <div style={{ color: "#475569", display: "grid", gap: 6, fontSize: 14 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
  <Calendar size={15} />
  <span className="straca-date">{formatDate(item.date)}</span>

  <a
    className="straca-event-action"
    href={buildCalendarLink(item)}
    target="_blank"
    rel="noreferrer"
    style={{
      marginLeft: 6,
      fontSize: 13,
      color: "#17447E",
      fontWeight: 600,
      textDecoration: "none",
      background: "#EAF3FF",
      borderRadius: 100,
      padding: "7px 12px",
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }}
  >
    <Calendar size={14} /> Calendario
  </a>
</div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
  <MapPin size={15} />

  <span className="straca-place">{item.place || "Da confermare"}</span>

  {item.place ? (
    <a
      className="straca-event-action"
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.place)}`}
      target="_blank"
      rel="noreferrer"
      style={{
        marginLeft: 6,
        fontSize: 13,
        color: "#17447E",
        fontWeight: 600,
        textDecoration: "none",
        background: "#EAF3FF",
        borderRadius: 100,
        padding: "7px 12px",
        display: "inline-flex",
        alignItems: "center",
        gap: 5
      }}
    >
      <MapPin size={14} /> Mappa
    </a>
  ) : null}
</div>
          </div>

          <div style={{ color: "#334155" }}>{item.description || ""}</div>

          {admin ? (
            <Button
              variant="outline"
              onClick={() => void deleteEvent(item.id)}
              disabled={deletingId === item.id}
            >
              <Trash2 size={16} /> Elimina
            </Button>
          ) : null}
        </div>
      </Card>
    );
  })
) : (
  <div>Nessun evento disponibile.</div>
)}
            </div>

            {(admin ? adminUpcomingEvents.length : upcomingEvents.length) > 5 ? (
  <div style={{ marginTop: 12 }}>
    <button
      onClick={() => setShowAllEvents((value) => !value)}
      style={{
        background: "transparent",
        border: "none",
        padding: 0,
        cursor: "pointer",
        fontSize: 16,
        fontWeight: 500,
        color: "#17447E",
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      {showAllEvents ? (
        <>
          <ChevronUp size={16} /> Mostra meno
        </>
      ) : (
        <>
          <ChevronDown size={16} /> Mostra altro
        </>
      )}
    </button>
  </div>
) : null}
          </section></div>
      <div className="v3-screen" hidden={appScreen !== "news"}>         <section
  style={{
    background: "#EAF3FF",
    border: "1px solid #DCE7F4",
    borderRadius: 24,
    padding: isMobile ? 16 : 20,
  }}
>
            <div style={{ marginBottom: 12 }}>
  <h2
  style={{
    margin: 0,
    fontSize: isMobile ? 24 : 30,
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#17447E"
  }}
>
  <ChevronRight size={22} color="#17447E" />
  Info alert

</h2>
</div>
            <div style={{ display: "grid", gap: 16 }}>
  {bootLoading ? (
    <div>Caricamento news...</div>
  ) : news.length ? (
    news.map((item) => (
  <Card key={item.id}>
    <div
      style={{
        padding: isMobile ? 14 : 20,
        display: "grid",
        gap: 10,
        borderRadius: 20,
        background: "white",
      }}
    >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
  <div style={{ display: "grid", gap: 8 }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ fontSize: 12, textTransform: "uppercase", color: "#17447E", fontWeight: 500 }}>
        News
      </div>

      {isToday(item.date) ? (
  <span
    style={{
      fontSize: 11,
      fontWeight: 500,
      color: "#C92736",
      background: "#fee2e2",
      borderRadius: 999,
      padding: "4px 8px",
    }}
  >
    OGGI
  </span>
) : null}
    </div>

    <div style={{ fontSize: isMobile ? 19 : 22, fontWeight: 600 }}>{item.title}</div>
  </div>
                      <div style={{ border: "1px solid #D5E3F5", borderRadius: 999, padding: "6px 10px", height: "fit-content",
                  whiteSpace: "nowrap",
                  flexShrink: 0, color: "#17447E" }}>
                        {formatDate(item.date)}
                      </div>
                    </div>
                    <div style={{ color: "#334155" }}>{item.body || ""}</div>
                    {admin ? (
                      <Button variant="outline" onClick={() => void deleteNews(item.id)} disabled={deletingId === item.id}>
                        <Trash2 size={16} /> Elimina
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))
  ) : (
    <div>Nessuna news disponibile.</div>
  )}
</div>
          </section></div>
      <div className="v3-screen" hidden={appScreen !== "members"}><h1 style={{display:"flex",alignItems:"center",gap:8,color:"#17447E"}}><ChevronRight size={22} color="#17447E" aria-hidden="true"/>Area soci</h1><Card>
  <div
    style={{
      padding: isMobile ? 16 : 24,
      background: "#17447E",
      color: "white",
      borderRadius: 24,
    }}
  >
    <button
      onClick={() => setMembersAreaOpen((value) => !value)}
      style={{
        width: "100%",
        background: "transparent",
        border: "none",
        color: "white",
        padding: 0,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        textAlign: "left",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.18)",
            borderRadius: 16,
            padding: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Lock size={18} color="#fde68a" />
        </div>

        <div>
          <div style={{ fontWeight: 500, color: "white" }}>
            Area soci
          </div>
          <div style={{ color: "#D5E3F5", fontSize: 14 }}>
            Effettua il login
          </div>
        </div>
      </div>

      {membersAreaOpen ? (
        <ChevronUp size={18} color="#D5E3F5" />
      ) : (
        <ChevronDown size={18} color="#D5E3F5" />
      )}
    </button>

    {membersAreaOpen ? (
      <div style={{ marginTop: 16 }}>
        {!memberLoggedIn ? (
          <div style={{ display: "grid", gap: 12 }}>
            <p style={{ color: "#D5E3F5", margin: 0 }}>
            
            </p>

            <Field label="Password area soci">
  <div style={{ position: "relative" }}>
    <TextInput
      type={showMemberPassword ? "text" : "password"}
      value={memberPassword}
      onChange={(e) => setMemberPassword(e.target.value)}
      style={{ paddingRight: 44 }}
    />

    <button
      type="button"
      onClick={() => setShowMemberPassword((v) => !v)}
      style={{
        position: "absolute",
        top: "50%",
        right: 10,
        transform: "translateY(-50%)",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {showMemberPassword ? (
        <EyeOff size={18} color="#64748b" />
      ) : (
        <Eye size={18} color="#64748b" />
      )}
    </button>
  </div>
</Field>

            {memberError ? (
              <div
                style={{
                  color: "#fecaca",
                  background: "rgba(127,29,29,0.35)",
                  border: "1px solid rgba(248,113,113,0.35)",
                  borderRadius: 12,
                  padding: 10,
                  fontSize: 14,
                }}
              >
                {memberError}
              </div>
            ) : null}

            <Button variant="secondary" onClick={loginMembersArea}>
              Accedi
            </Button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                background: "rgba(255,255,255,0.06)",
                padding: 12,
                borderRadius: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#86efac" }}>
                <ShieldCheck size={16} /> Sessione soci attiva
              </div>

              <Button variant="outline" onClick={logoutMembersArea}>
                <LogOut size={16} /> Esci
              </Button>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
  <div style={{ color: "#D5E3F5", fontSize: 14 }}>
    
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr",
      gap: 10,
    }}
  >
    <Button
  variant={membersSection === "attendance" ? "secondary" : "outline"}
  onClick={() => {
  setMembersSection((prev) => (prev === "attendance" ? "home" : "attendance"));
}}
>
  Presenze eventi
</Button>

<Button
  variant={membersSection === "materials" ? "secondary" : "outline"}
  onClick={() => setMembersSection((prev) => (prev === "materials" ? "home" : "materials"))}
>
  Materiale soci
</Button>
  </div>

  {membersSection === "attendance" ? (
  <div
    style={{
      marginTop: 8,
      display: "grid",
      gap: 12,
      background: "rgba(255,255,255,0.06)",
      borderRadius: 16,
      padding: 12,
    }}
  >
    <div style={{ fontWeight: 500, color: "white" }}>Presenze eventi</div>

    {adminUpcomingEvents.length === 0 ? (
      <div style={{ color: "#D5E3F5", fontSize: 14 }}>
        Nessun evento disponibile.
      </div>
    ) : (
      adminUpcomingEvents.map((event) => {
        const form = getAttendanceFormValue(event.id);
        const responses = attendanceResponses[event.id] || [];
        const responsesOpen = attendanceResponsesOpen[event.id] || false;
        const groupedResponses = getGroupedAttendanceResponses(responses);
        const eventError = attendanceErrorByEvent[event.id] || "";
        const eventMessage = attendanceMessageByEvent[event.id] || "";
        const eventConfirmation = attendanceConfirmationByEvent[event.id];

        return (
          <div
            key={event.id}
            style={{
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 16,
              padding: 12,
              display: "grid",
              gap: 10,
              background: "rgba(255,255,255,0.04)",
            }}
          >
            <div>
              <div style={{ fontWeight: 500, color: "white" }}>{event.title}</div>
              <div style={{ fontSize: 13, color: "#D5E3F5", marginTop: 4 }}>
                {formatDate(event.date)}
                {event.time ? ` • ${event.time}` : ""}
              </div>
            </div>

            <Field label="Nome socio">
              <TextInput
                value={form.name}
                onChange={(e) =>
                  updateAttendanceForm(event.id, { name: e.target.value })
                }
                placeholder="Inserisci il tuo nome"
              />
            </Field>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  updateAttendanceForm(event.id, { status: "present" })
                }
                style={{
                  padding: "12px 10px",
                  borderRadius: 16,
                  cursor: "pointer",
                  fontWeight: 500,
                  fontSize: 14,
                  whiteSpace: "nowrap",
                  ...getAttendanceStatusStyles(
                    "present",
                    form.status === "present"
                  ),
                }}
              >
                Presente
              </button>

              <button
                type="button"
                onClick={() =>
                  updateAttendanceForm(event.id, { status: "absent" })
                }
                style={{
                  padding: "12px 10px",
                  borderRadius: 16,
                  cursor: "pointer",
                  fontWeight: 500,
                  fontSize: 14,
                  whiteSpace: "nowrap",
                  ...getAttendanceStatusStyles(
                    "absent",
                    form.status === "absent"
                  ),
                }}
              >
                Assente
              </button>

              <button
                type="button"
                onClick={() =>
                  updateAttendanceForm(event.id, { status: "maybe" })
                }
                style={{
                  padding: "12px 10px",
                  borderRadius: 16,
                  cursor: "pointer",
                  fontWeight: 500,
                  fontSize: 14,
                  whiteSpace: "nowrap",
                  ...getAttendanceStatusStyles("maybe", form.status === "maybe"),
                }}
              >
                Forse
              </button>
            </div>

            {eventError ? (
              <div
                style={{
                  color: "#fecaca",
                  background: "rgba(127,29,29,0.35)",
                  border: "1px solid rgba(248,113,113,0.35)",
                  borderRadius: 12,
                  padding: 10,
                  fontSize: 14,
                }}
              >
                {eventError}
              </div>
            ) : null}

            {eventMessage ? (
              <div
                style={{
                  color: "#bbf7d0",
                  background: "rgba(20,83,45,0.35)",
                  border: "1px solid rgba(74,222,128,0.35)",
                  borderRadius: 12,
                  padding: 10,
                  fontSize: 14,
                }}
              >
                {eventMessage}
              </div>
            ) : null}

            {eventConfirmation ? (
              <div
                style={{
                  color: "#fde68a",
                  background: "rgba(113,63,18,0.35)",
                  border: "1px solid rgba(250,204,21,0.35)",
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 14,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ whiteSpace: "pre-line" }}>
                  {eventConfirmation.message}
                </div>

               <div
  style={{
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  }}
>
  <div style={{ flex: "1 1 140px" }}>
    <Button
      variant="secondary"
      onClick={() => void confirmAttendanceUpdate(event.id)}
      disabled={attendanceLoadingByEvent[event.id]}
      style={{ width: "100%" }}
    >
      {attendanceLoadingByEvent[event.id] ? (
        <Loader2 size={16} />
      ) : null}
      Salva
    </Button>
  </div>

  <div style={{ flex: "1 1 140px" }}>
    <Button
      variant="outline"
      onClick={() => cancelAttendanceConfirmation(event.id)}
      style={{ width: "100%" }}
    >
      Modifica
    </Button>
  </div>
</div>
              </div>
            ) : null}

            <div style={{ display: "grid", gap: 6 }}>
              <Button
                onClick={() => void submitAttendance(event.id)}
                disabled={attendanceLoadingByEvent[event.id]}
                variant="dark"
              >
                {attendanceLoadingByEvent[event.id] ? (
                  <Loader2 size={16} />
                ) : null}
                Salva risposta
              </Button>

              <button
  type="button"
  onClick={() => void toggleAttendanceResponses(event.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#DCE7F4",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  justifyContent: "flex-start",
                }}
              >
                {responsesOpen ? (
  <>
    <ChevronUp size={14} /> Nascondi risposte
  </>
) : (
  <>
    <ChevronDown size={14} /> Mostra risposte
  </>
)}
              </button>
            </div>

            {responsesOpen ? (
              <div
                style={{
                  marginTop: 4,
                  fontSize: 13,
                  color: "#D5E3F5",
                  display: "grid",
                  gap: 6,
                  background: "rgba(255,255,255,0.04)",
                  borderRadius: 12,
                  padding: 10,
                }}
              >

                {attendanceResponsesLoading[event.id] ? (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <Loader2 size={14} />
    Caricamento risposte...
  </div>
) : attendanceResponsesError[event.id] ? (
  <div
    style={{
      color: "#fecaca",
      background: "rgba(127,29,29,0.35)",
      border: "1px solid rgba(248,113,113,0.35)",
      borderRadius: 12,
      padding: 10,
      fontSize: 13,
    }}
  >
    {attendanceResponsesError[event.id]}
  </div>
) : responses.length === 0 ? (
  <div>Nessuna risposta registrata.</div>
) : (() => {
  const grouped = getGroupedAttendanceResponses(attendanceResponses[event.id] || []);
  const open = attendanceCategoryOpen[event.id];

  const categories = [
    { key: "present", label: "Presenti", data: grouped.present },
    { key: "absent", label: "Assenti", data: grouped.absent },
    { key: "maybe", label: "Forse", data: grouped.maybe },
  ];

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {categories.map((cat) => {
        const isOpen = open === cat.key;

        return (
          <div
            key={cat.key}
            style={{
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 10,
              padding: 10,
            }}
          >
            {/* HEADER */}
            <button
              onClick={() => {
                setAttendanceCategoryOpen((prev) => ({
                  ...prev,
                  [event.id]: prev[event.id] === cat.key ? null : cat.key,
                }));
              }}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "none",
                border: "none",
                color: "white",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <span>
                {cat.label} ({cat.data.length})
              </span>
              <span style={{ display: "flex", alignItems: "center" }}>
  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
</span>
            </button>

            {/* CONTENUTO (lazy e leggero) */}
            {isOpen && (
              <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                {cat.data.slice(0, 30).map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: "6px 8px",
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.03)",
                      fontSize: 13,
                    }}
                  >
                    {r.name}
                  </div>
                ))}

                {cat.data.length > 30 && (
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>
                    + altri {cat.data.length - 30}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
})()}
              </div>
            ) : null}
          </div>
        );
      })
    )}
  </div>
) : null}

  {membersSection === "materials" ? (
    <div
      style={{
        display: "grid",
        gap: 12,
        background: "rgba(255,255,255,0.06)",
        padding: 12,
        borderRadius: 16,
      }}
    >
      <div style={{ fontWeight: 500, color: "white" }}>
        Materiale soci
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <a
          href={MEMBERS_MATERIAL_LINKS.music}
          target="_blank"
          rel="noreferrer"
          style={{ textDecoration: "none" }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.10)",
              borderRadius: 16,
              padding: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontWeight: 500, color: "white" }}>
                Spartiti e materiale
              </div>
              <div style={{ fontSize: 13, color: "#D5E3F5" }}>
                Visualizza documenti
              </div>
            </div>

            <ExternalLink size={16} color="#D5E3F5" />
          </div>
        </a>

        <a
          href={MEMBERS_MATERIAL_LINKS.media}
          target="_blank"
          rel="noreferrer"
          style={{ textDecoration: "none" }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.10)",
              borderRadius: 16,
              padding: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontWeight: 500, color: "white" }}>
                Foto e video soci
              </div>
              <div style={{ fontSize: 13, color: "#D5E3F5" }}>
                Carica contenuti
              </div>
            </div>

            <ExternalLink size={16} color="#D5E3F5" />
          </div>
        </a>
        <a
  href="https://drive.google.com/drive/folders/1sGocOLvYmaYClLApKdhp2sUW4DAh9ps3?usp=sharing"
  target="_blank"
  rel="noreferrer"
  style={{ textDecoration: "none" }}
>
  <div
    style={{
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.10)",
      borderRadius: 16,
      padding: 12,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    }}
  >
    <div>
      <div style={{ fontWeight: 500, color: "white" }}>
        Materiale ricerca sponsor
      </div>
      <div style={{ fontSize: 13, color: "#D5E3F5" }}>
        Visualizza documenti
      </div>
    </div>

    <ExternalLink size={16} color="#D5E3F5" />
  </div>
</a>
      </div>
    </div>
  ) : null}
</div>

          </div>
        )}
      </div>
    ) : null}
  </div>
</Card>          </div>
      <div className="v3-screen" hidden={appScreen !== "admin"}><div className="v3-section-title"><h1>Amministrazione</h1><button type="button" onClick={() => navigateApp("more")}>Indietro</button></div>          <Card>
  <div
    style={{
      padding: isMobile ? 16 : 24,
      background: "#17447E",
      color: "white",
      borderRadius: 24,
    }}
  >
    <button
  onClick={() => setAdminPanelOpen((value) => !value)}
  style={{
    width: "100%",
    background: "transparent",
    border: "none",
    color: "white",
    padding: 0,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    textAlign: "left",
  }}
>
  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <div
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.18)",
        borderRadius: 16,
        padding: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Lock size={18} color="#fde68a" />
    </div>

    <div>
      <div style={{ fontWeight: 500, color: "white" }}>
        Area amministratore
      </div>
      <div style={{ color: "#D5E3F5", fontSize: 14 }}>
        Effettua il login
      </div>
    </div>
  </div>

  {adminPanelOpen ? (
    <ChevronUp size={18} color="#D5E3F5" />
  ) : (
    <ChevronDown size={18} color="#D5E3F5" />
  )}
</button>

    {adminPanelOpen ? (
      <div style={{ marginTop: 16 }}>
        {!admin ? (
          <div style={{ display: "grid", gap: 12 }}>
            <p style={{ color: "#D5E3F5", margin: 0 }}>
              
            </p>
            <Field label="Password amministratore">
  <div style={{ position: "relative" }}>
    <TextInput
      type={showAdminPassword ? "text" : "password"}
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      style={{ paddingRight: 44 }}
    />

    <button
      type="button"
      onClick={() => setShowAdminPassword((v) => !v)}
      style={{
        position: "absolute",
        top: "50%",
        right: 10,
        transform: "translateY(-50%)",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {showAdminPassword ? (
        <EyeOff size={18} color="#64748b" />
      ) : (
        <Eye size={18} color="#64748b" />
      )}
    </button>
  </div>
</Field>
            <Button variant="secondary" onClick={() => void login()} disabled={loading}>
              {loading ? <Loader2 size={16} /> : null} Accedi
            </Button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 20 }}>
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      background: "rgba(255,255,255,0.06)",
      padding: 12,
      borderRadius: 16,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#86efac" }}>
      <ShieldCheck size={16} /> Sessione attiva
    </div>
    <Button variant="outline" onClick={() => void logout()}>
      <LogOut size={16} /> Esci
    </Button>
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr",
      gap: 10,
    }}
  >
    <Button
      variant={adminSection === "surveys" ? "secondary" : "outline"}
      onClick={() => setAdminSection("surveys")}
    >
      Risultati sondaggi
    </Button>

    <Button
      variant={adminSection === "events" ? "secondary" : "outline"}
      onClick={() => setAdminSection("events")}
    >
      Aggiungi eventi
    </Button>

    <Button
      variant={adminSection === "news" ? "secondary" : "outline"}
      onClick={() => setAdminSection("news")}
    >
      Aggiungi news
    </Button>
    <Button variant={adminSection === "push" ? "secondary" : "outline"} onClick={() => setAdminSection("push")}>Notifiche push</Button>
    <Button variant={adminSection === "stracai" ? "secondary" : "outline"} onClick={() => setAdminSection("stracai")}>StracAI</Button>
    <Button variant="outline" onClick={() => { window.location.href = "/shop-admin"; }}>Straca Shop</Button>
  </div>
  {adminSection === "stracai" ? <StracAIAdmin/> : null}
  {adminSection === "push" ? (
    <div style={{display:"grid",gap:14}}>
      <h3 style={{margin:0}}>Centrale notifiche</h3>
      <p style={{margin:0,fontSize:14}}>Comunicazioni pubbliche: non inserire informazioni riservate ai soci.</p>
      <Field label="Modelli rapidi (modificabili)">
        <select style={{width:"100%",padding:12,borderRadius:10,color:"#17447E",background:"#fff"}} value="" onChange={e=>{
          const templates:Record<string,{title:string,message:string,destination:string}>={event:{title:"La Straca ti aspetta! 🎺",message:"Scopri i prossimi appuntamenti nella nostra agenda.",destination:"agenda"},news:{title:"Novità dalla Straca!",message:"Leggi le ultime notizie nella StracAPP.",destination:"news"},general:{title:"Comunicazione Stracaganass",message:"Scopri le novità nella StracAPP.",destination:"home"}};
          if(templates[e.target.value])setPushDraft(templates[e.target.value]);
        }}><option value="">Scegli un modello</option><option value="event">Evento / appuntamento</option><option value="news">News</option><option value="general">Comunicazione generale</option></select>
      </Field>
      <Field label="Titolo (max 80 caratteri)">
        <TextInput value={pushDraft.title} onChange={e=>setPushDraft(d=>({...d,title:e.target.value.slice(0,80)}))}/>
      </Field>
      <Field label="Messaggio (max 240 caratteri)">
        <TextArea value={pushDraft.message} onChange={e=>setPushDraft(d=>({...d,message:e.target.value.slice(0,240)}))}/>
      </Field>
      <Field label="Pagina da aprire">
        <select style={{width:"100%",padding:12,borderRadius:10,color:"#17447E",background:"#fff"}} value={pushDraft.destination} onChange={e=>setPushDraft(d=>({...d,destination:e.target.value}))}>
          <option value="home">Home</option><option value="agenda">Agenda</option><option value="news">News</option>
        </select>
      </Field>
      <div style={{background:"#FFF5CE",color:"#17447E",padding:16,borderRadius:16,overflowWrap:"anywhere"}}>
        <div style={{fontSize:12,marginBottom:8}}>ANTEPRIMA · STRACAPP</div>
        <strong>{pushDraft.title || "Titolo della notifica"}</strong>
        <div style={{fontSize:14,whiteSpace:"pre-wrap"}}>{pushDraft.message || "Testo della notifica"}</div>
      </div>
      <Field label="Programmazione (facoltativa)">
        <TextInput type="datetime-local" value={pushSchedule} onChange={e=>setPushSchedule(e.target.value)}/>
        <div style={{fontSize:12,marginTop:6}}>Orario locale del dispositivo. La conferma mostra l'ora svizzera. Lascia vuoto per inviare subito. La programmazione vale anche per la prova individuale.</div>
      </Field>
      {pushSchedule?<Button variant="outline" onClick={()=>setPushSchedule("")}>Rimuovi programmazione</Button>:null}
      <Button variant="outline" disabled={pushSending||!pushDraft.title.trim()||!pushDraft.message.trim()} onClick={()=>void sendPush("test")}>{pushSchedule?"Programma prova al mio dispositivo":"Invia prova al mio dispositivo"}</Button>
      <Button disabled={pushSending||!pushDraft.title.trim()||!pushDraft.message.trim()} onClick={()=>void sendPush("all")}>{pushSending?"Invio in corso…":pushSchedule?"Programma invio a tutti":"Invia a tutti gli iscritti"}</Button>
      {pushResult?<div role="status" style={{fontSize:13,overflowWrap:"anywhere"}}>{pushResult}</div>:null}
      <div style={{borderTop:"1px solid rgba(255,255,255,.2)",paddingTop:16,display:"grid",gap:10}}>
        <h3 style={{margin:0}}>Storico e statistiche</h3>
        <div style={{fontSize:13}}>Ultimi 50 messaggi disponibili su OneSignal. Le metriche dipendono dalla piattaforma e possono aggiornarsi in ritardo.</div>
        <Button variant="outline" disabled={historyLoading} onClick={()=>void loadPushHistory()}>{historyLoading?"Caricamento…":historyLoaded?"Aggiorna storico":"Carica storico"}</Button>
        {historyError?<div role="status">{historyError}</div>:null}
        {historyLoaded&&!pushHistory.length?<div>Nessun messaggio disponibile.</div>:null}
        {pushHistory.map(item=><div key={item.id} style={{background:"rgba(255,255,255,.07)",padding:12,borderRadius:12,overflowWrap:"anywhere",fontSize:13,display:"grid",gap:6}}>
          <strong>{item.title||"Notifica"}</strong><div>{item.message}</div>
          <div>{item.canceled?"Annullata":item.completedAt?"Elaborazione completata":item.sendAfter&&item.sendAfter*1000>Date.now()?"Programmata":"In elaborazione / stato non confermato"} · {pushDateLabel(item.sendAfter||item.queuedAt)}</div>
          <div>Accettate dal servizio push: {item.successful??"—"} · Conferme ricezione: {item.received??"—"}</div>
          <div>Fallite: {item.failed??"—"} · Errori: {item.errored??"—"} · Interazioni: {item.converted??"—"}</div>
        </div>)}
        <a href="https://app.onesignal.com/apps/dbcc4574-fe7f-4dc2-ac5a-0d3babdfa9b3" target="_blank" rel="noopener noreferrer" style={{color:"inherit",textDecoration:"underline",fontSize:13}}>Apri OneSignal per gestione e annullamento degli invii programmati</a>
      </div>
    </div>
  ):null}

  {adminSection === "surveys" ? (
    <div
      style={{
        display: "grid",
        gap: 12,
        background: "rgba(255,255,255,0.06)",
        padding: 12,
        borderRadius: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
        <ShieldCheck size={16} /> Risultati sondaggi
      </div>

      {adminUpcomingEvents.length === 0 ? (
  <div style={{ color: "#D5E3F5", fontSize: 14 }}>
    Nessun evento disponibile.
  </div>
) : (
  adminUpcomingEvents.map((event) => {
          const responses = getAdminEventResponses(event.id);
          const counts = getAdminEventCounts(event.id);

          return (
            <div
              key={event.id}
              style={{
                display: "grid",
                gap: 10,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 16,
                padding: 12,
              }}
            >
              <div
  style={{
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  }}
>
  <div>
    <div style={{ fontWeight: 500, color: "white" }}>{event.title}</div>
    <div style={{ fontSize: 13, color: "#D5E3F5", marginTop: 4 }}>
      {formatDate(event.date)}{event.time ? ` • ${event.time}` : ""}
    </div>
  </div>

  <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: 6,
    flex: "0 0 auto",
  }}
>
  <button
    type="button"
    onClick={() => startEditEvent(event)}
    title="Modifica evento"
    style={{
      background: "transparent",
      border: "none",
      padding: 4,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
    }}
  >
    <Pencil size={15} color="#D5E3F5" />
  </button>

  <button
  type="button"
  onClick={() => void toggleEventVisibility(event)}
  title={(event.visible ?? true) ? "Nascondi evento" : "Mostra evento"}
  style={{
    background: "transparent",
    border: "none",
    padding: 4,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  }}
>
  {(event.visible ?? true) ? (
    <Eye size={16} color="#60a5fa" />
  ) : (
    <EyeOff size={16} color="#94a3b8" />
  )}
</button>

  <button
    type="button"
    onClick={() => void copyWhatsAppEventText(event)}
    title="Copia testo WhatsApp"
    style={{
      background: "transparent",
      border: "none",
      padding: 4,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
    }}
  >
    <MessageCircle size={16} color="#86efac" />
  </button>
</div>
</div>

{editingEventId === event.id ? (
  <div
    style={{
      display: "grid",
      gap: 10,
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.10)",
      borderRadius: 14,
      padding: 12,
    }}
  >
    <Field label="Titolo">
      <TextInput
        value={editEventForm.title}
        onChange={(e) => setEditEventForm({ ...editEventForm, title: e.target.value })}
      />
    </Field>

    <Field label="Data">
      <TextInput
        type="date"
        value={editEventForm.date}
        onChange={(e) => setEditEventForm({ ...editEventForm, date: e.target.value })}
      />
    </Field>

    <Field label="Ora">
      <TextInput
        type="time"
        value={editEventForm.time}
        onChange={(e) => setEditEventForm({ ...editEventForm, time: e.target.value })}
      />
    </Field>

    <Field label="Luogo">
      <TextInput
        value={editEventForm.place}
        onChange={(e) => setEditEventForm({ ...editEventForm, place: e.target.value })}
      />
    </Field>

    <Field label="Descrizione">
      <TextArea
        value={editEventForm.description}
        onChange={(e) => setEditEventForm({ ...editEventForm, description: e.target.value })}
      />
    </Field>

    <Field label="Info cibo">
      <TextInput
        value={editEventForm.food_info}
        onChange={(e) => setEditEventForm({ ...editEventForm, food_info: e.target.value })}
      />
    </Field>

    <Field label="Info suonate">
      <TextInput
        value={editEventForm.music_info}
        onChange={(e) => setEditEventForm({ ...editEventForm, music_info: e.target.value })}
      />
    </Field>

    <Field label="Termine ore">
      <TextInput
        value={editEventForm.end_time_info}
        onChange={(e) => setEditEventForm({ ...editEventForm, end_time_info: e.target.value })}
      />
    </Field>

    <Field label="Info supplementari">
      <TextArea
        value={editEventForm.extra_info}
        onChange={(e) => setEditEventForm({ ...editEventForm, extra_info: e.target.value })}
      />
    </Field>

    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      <Button onClick={() => void saveEventEdit()} disabled={loading}>
        {loading ? <Loader2 size={16} /> : null} Salva modifiche
      </Button>

      <Button variant="outline" onClick={cancelEditEvent}>
        Annulla
      </Button>
    </div>
  </div>
) : null}
              
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    borderRadius: 12,
                    padding: "10px 8px",
                    background: "rgba(255,255,255,0.05)",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#D5E3F5", textTransform: "uppercase" }}>
                    Totale
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 18 }}>{counts.total}</div>
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    padding: "10px 8px",
                    background: "rgba(22,163,74,0.12)",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#86efac", textTransform: "uppercase" }}>
                    Presenti
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 18, color: "#86efac" }}>
                    {counts.present}
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    padding: "10px 8px",
                    background: "rgba(220,38,38,0.12)",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#fca5a5", textTransform: "uppercase" }}>
                    Assenti
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 18, color: "#fca5a5" }}>
                    {counts.absent}
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    padding: "10px 8px",
                    background: "rgba(234,179,8,0.12)",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 11, color: "#fde68a", textTransform: "uppercase" }}>
                    Forse
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 18, color: "#fde68a" }}>
                    {counts.maybe}
                  </div>
                </div>
              </div>

              {responses.length > 0 ? (
                <div style={{ display: "grid", gap: 6 }}>
                  {(["present", "absent", "maybe"] as AttendanceStatus[]).map((status) => {
                    const items = responses.filter((response) => response.status === status);

                    if (items.length === 0) return null;

                    return (
                      <div key={status} style={{ display: "grid", gap: 4 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 500,
                            color:
                              status === "present"
                                ? "#86efac"
                                : status === "absent"
                                ? "#fca5a5"
                                : "#fde68a",
                            textTransform: "uppercase",
                          }}
                        >
                          {status === "present" && "Presenti"}
                          {status === "absent" && "Assenti"}
                          {status === "maybe" && "Forse"}
                        </div>

                        <div style={{ fontSize: 13, color: "#DCE7F4", lineHeight: 1.5 }}>
                          {items.map((item) => item.name).join(", ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontSize: 13, color: "#D5E3F5" }}>
                  Nessuna risposta registrata.
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  ) : null}

  {adminSection === "events" ? (
  <div style={{ display: "grid", gap: 12 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
      <Plus size={16} /> Nuovo evento
    </div>

    <Field label="Titolo">
      <TextInput
        value={eventForm.title}
        onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
      />
    </Field>

    <Field label="Data">
      <TextInput
        type="date"
        value={eventForm.date}
        onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
      />
    </Field>

    <Field label="Ora">
      <TextInput
        type="time"
        value={eventForm.time}
        onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
      />
    </Field>

    <Field label="Luogo">
      <TextInput
        value={eventForm.place}
        onChange={(e) => setEventForm({ ...eventForm, place: e.target.value })}
      />
    </Field>

    <Field label="Descrizione">
      <TextArea
        value={eventForm.description}
        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
      />
    </Field>

    {/* 👇 NUOVI CAMPI */}

    <Field label="Info cibo">
      <TextInput
        value={eventForm.food_info}
        onChange={(e) => setEventForm({ ...eventForm, food_info: e.target.value })}
      />
    </Field>

    <Field label="Info suonate">
      <TextInput
        value={eventForm.music_info}
        onChange={(e) => setEventForm({ ...eventForm, music_info: e.target.value })}
      />
    </Field>

    <Field label="Termine ore">
      <TextInput
        value={eventForm.end_time_info}
        onChange={(e) => setEventForm({ ...eventForm, end_time_info: e.target.value })}
      />
    </Field>

    <Field label="Info supplementari">
      <TextArea
        value={eventForm.extra_info}
        onChange={(e) => setEventForm({ ...eventForm, extra_info: e.target.value })}
      />
    </Field>

    <Button onClick={() => void addEvent()} disabled={loading}>
      {loading ? <Loader2 size={16} /> : null} Aggiungi evento
    </Button>
  </div>
) : null}

  {adminSection === "news" ? (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
        <Newspaper size={16} /> Nuova notizia
      </div>
      <Field label="Titolo">
        <TextInput
          value={newsForm.title}
          onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
        />
      </Field>
      <Field label="Data">
        <TextInput
          type="date"
          value={newsForm.date}
          onChange={(e) => setNewsForm({ ...newsForm, date: e.target.value })}
        />
      </Field>
      <Field label="Testo">
        <TextArea
          value={newsForm.body}
          onChange={(e) => setNewsForm({ ...newsForm, body: e.target.value })}
        />
      </Field>
      <Button variant="secondary" onClick={() => void addNews()} disabled={loading}>
        {loading ? <Loader2 size={16} /> : null} Aggiungi notizia
      </Button>
    </div>
  ) : null}
</div>
        )}
      </div>
    ) : null}
  </div>
</Card></div>
      <div className="v3-screen" hidden={appScreen !== "more"}>
        <section
  style={{
    background: "#EAF3FF",
    border: "1px solid #DCE7F4",
    borderRadius: 24,
    padding: isMobile ? 16 : 20,
  }}
>
            <div style={{ marginBottom: 12 }}>
  <h2
    style={{
      margin: 0,
      fontSize: isMobile ? 24 : 30,
      display: "flex",
      alignItems: "center",
      gap: 8,
      color: "#17447E"
    }}
  >
    <ChevronRight size={22} color="#17447E" />
  Link e contatti
  </h2>
</div>
           <div
  style={{
    display: "grid",
    gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)",
    gap: 16,
  }}
>
              {config.links.map((link) => (
                <a href={link.url} target="_blank" rel="noreferrer" key={link.id}>
                  <Card>
                    <div
  style={{
    padding: isMobile ? 14 : 20,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  }}
>
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    
    {/* ICONA DINAMICA */}
    {link.id === "site" && <Globe size={18} color="#17447E" />}
    {link.id === "facebook" && <Facebook size={18} color="#1877F2" />}
    {link.id === "instagram" && <Instagram size={18} color="#E1306C" />}
    {link.id === "whatsapp" && <MessageCircle size={18} color="#25D366" />}

    <div>
      <div style={{ fontWeight: 500 }}>{link.label}</div>
      <div style={{ fontSize: 14, color: "#64748b" }}>
        Apri collegamento
      </div>
    </div>
  </div>

  <ExternalLink size={16} color="#17447E" />
</div>
                  </Card>
                </a>
              ))}
              <a href="mailto:info@stracaganass.com">
                  <Card>
                    <div style={{padding:isMobile ? 14 : 20,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0}}>
                        <Mail size={18} color="#17447E" style={{flexShrink:0}}/>
                        <div><div style={{fontWeight:500}}>Contattaci</div><div style={{fontSize:14,color:"#64748b"}}>info@stracaganass.com</div></div>
                      </div>
                      <ExternalLink size={16} color="#17447E" style={{flexShrink:0}}/>
                    </div>
                  </Card>
                </a>
            </div>
          </section>
        <section style={{display:"grid",gap:12,minWidth:0}}>
          <h2 style={{display:"flex",alignItems:"center",gap:8,color:"#17447E",fontWeight:600,margin:"0 0 4px",fontSize:isMobile ? 24 : 30}}><ChevronRight size={22}/> Altro</h2>
          <Card>
  <div style={{ padding: isMobile ? 16 : 24 }}>
    <button
      onClick={() => setNotificationsPanelOpen((value) => !value)}
      style={{
        width: "100%",
        background: "transparent",
        border: "none",
        padding: 0,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        textAlign: "left",
      }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div
          style={{
            background: "white",
            border: "1px solid #fde68a",
            borderRadius: 16,
            padding: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Bell size={18} color="#d97706" />
        </div>

        <div>
          <div style={{ fontWeight: 500, color: "#17447E" }}>
            Status delle notifiche push
          </div>
          <div style={{ color: "#64748b", fontSize: 14 }}>
            Attiva le notifiche push
          </div>
        </div>
      </div>

      {notificationsPanelOpen ? (
        <ChevronUp size={18} color="#64748b" />
      ) : (
        <ChevronDown size={18} color="#64748b" />
      )}
    </button>

    {notificationsPanelOpen ? (
      <div style={{ marginTop: 16 }}>
        {pushEnabled ? (
          <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:8,alignItems:"stretch"}}>
            <div role="status" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,background:"#E8F5E9",color:"#15803d",border:"1px solid #B8DFC0",borderRadius:12,padding:"10px 6px",fontSize:13,fontWeight:600,textAlign:"center",minWidth:0,boxSizing:"border-box",lineHeight:1.3}}>
              <CheckCircle size={16} style={{flexShrink:0}}/><span>Notifiche attive</span>
            </div>
            <button type="button" disabled={loading} onClick={() => void disableNotifications()} style={{display:"flex",alignItems:"center",justifyContent:"center",minWidth:0,background:"white",color:"#17447E",border:"1px solid #D5E3F5",borderRadius:12,padding:"10px 6px",fontSize:13,fontWeight:600,fontFamily:"inherit",lineHeight:1.3,cursor:loading?"wait":"pointer",opacity:loading ? 0.65 : 1}}>
              {loading?"Attendi…":"Disattiva notifiche"}
            </button>
          </div>
        ) : (
          <Button onClick={() => void enableNotifications()} disabled={loading}>
            {loading ? <Loader2 size={16} /> : null} Attiva notifiche
          </Button>
        )}
        <div style={{marginTop:12,display:"grid",gap:6,fontSize:13,fontWeight:500}}>
          <div style={{display:"flex",alignItems:"center",gap:6,color:browserPermissionGranted?"#15803d":"#64748b"}}>
            {browserPermissionGranted?<CheckCircle size={14}/>:<XCircle size={14}/>} Browser autorizzato
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6,color:deviceRegistered?"#15803d":"#64748b"}}>
            {deviceRegistered?<CheckCircle size={14}/>:<XCircle size={14}/>} Dispositivo registrato
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6,color:subscriptionActive?"#15803d":"#64748b"}}>
            {subscriptionActive?<CheckCircle size={14}/>:<XCircle size={14}/>} Iscrizione attiva
          </div>
        </div>
      </div>
    ) : null}
  </div>
</Card>
          <Card><div style={{padding:isMobile ? 16 : 24}}><button type="button" onClick={() => navigateApp("admin")} style={{width:"100%",background:"transparent",border:0,padding:0,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,textAlign:"left",color:"#17447E"}}><span style={{display:"flex",alignItems:"center",gap:12,minWidth:0}}><span style={{display:"flex",alignItems:"center",justifyContent:"center",padding:10,border:"1px solid #DCE7F4",borderRadius:16,flexShrink:0}}><ShieldCheck size={18}/></span><span><span style={{display:"block",fontWeight:500}}>Area amministratore</span><span style={{display:"block",fontSize:14,color:"#64748b"}}>Accesso riservato</span></span></span><ChevronRight size={18} color="#64748b" style={{flexShrink:0}}/></button></div></Card>
          {!appInstalled ? (
  <Card>
    <div style={{ padding: isMobile ? 16 : 24 }}>
      <button
        onClick={() => setInstallPanelOpen((value) => !value)}
        style={{
          width: "100%",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          textAlign: "left",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              background: "white",
              border: "1px solid #D5E3F5",
              borderRadius: 16,
              padding: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Smartphone size={20} color="#17447E" />
          </div>

          <div>
            <div style={{ fontWeight: 500, color: "#17447E" }}>
              Installa StracAPP
            </div>

            <div style={{ color: "#64748b", fontSize: 14 }}>
              Per sistemi iPhone o Android
            </div>
          </div>
        </div>

        {installPanelOpen ? (
          <ChevronUp size={18} color="#64748b" />
        ) : (
          <ChevronDown size={18} color="#64748b" />
        )}
      </button>

      {installPanelOpen ? (
        <div style={{ marginTop: 16 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 12,
            }}
          >
            <Button
              onClick={() => void handleInstallClick()}
              disabled={appInstalled}
            >
              {appInstalled ? (
                <>
                  <CheckCircle size={16} /> Installato
                </>
              ) : (
                "Guida installazione"
              )}
            </Button>
          </div>

          {installChecked && appInstalled ? (
            <div
              style={{
                marginTop: 8,
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "#15803d",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <CheckCircle size={14} /> Webapp installata correttamente
            </div>
          ) : null}

          {showIosHelp ? (
            <div
              style={{
                marginTop: 16,
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                borderRadius: 16,
                padding: 16,
                color: "#7c2d12",
              }}
            >
              <strong>Installazione su iPhone</strong>

              <ol style={{ marginTop: 8, paddingLeft: 18 }}>
                <li>Aperto il link ricevuto in Safari</li>
                <li>Tocca il pulsante Condividi</li>
                <li>Seleziona “Aggiungi a schermata Home”</li>
                <li>Conferma</li>
              </ol>

              <div style={{ marginTop: 12 }}>
                <Button
                  variant="outline"
                  onClick={() => setShowIosHelp(false)}
                >
                  Chiudi
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  </Card>
) : null}
        </section>
      </div>
      <StracAIChat open={stracaiOpen} onClose={()=>setStracaiOpen(false)}/>
      <nav className="v3-nav" aria-label="Navigazione principale">
        <div>{navigation.map(({key,label,Icon}) => {
          const unread=(key==="agenda"&&hasNewEvents&&appScreen!=="agenda")||(key==="news"&&hasNewNews&&appScreen!=="news");
          return <button type="button" key={key} aria-label={unread?label+", novità":label} aria-current={appScreen === key || (key === "more" && appScreen === "admin") ? "page" : undefined} onClick={() => navigateApp(key)}>
            <span style={{position:"relative",display:"inline-flex"}}><Icon size={22}/>{unread?<span aria-hidden="true" style={{position:"absolute",top:-3,right:-5,width:9,height:9,borderRadius:"50%",background:"#C92736",boxShadow:"0 0 0 2px #fff",pointerEvents:"none"}}/>:null}</span><span>{label}</span>
          </button>;
        })}</div>
      </nav>
    </main>
  );
}
