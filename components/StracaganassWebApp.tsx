"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import OneSignal from "react-onesignal";
import { motion } from "framer-motion";
import {
  Bell,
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

const BIRTHDAYS = [
  { day: "18-01", name: "Romina" },
  
  { day: "02-02", name: "Samuel" },
  { day: "10-02", name: "Carmela" },
  { day: "10-02", name: "David" },
  { day: "15-02", name: "Krystan" },
  { day: "28-02", name: "Valérie" },

  { day: "27-03", name: "Giulia" },
  { day: "31-03", name: "Alessandra" },

  { day: "10-04", name: "Alan" },
  { day: "11-04", name: "Dennis" },
  { day: "12-04", name: "Adriana" },
  { day: "18-04", name: "Prisca" },

  { day: "14-05", name: "Samantha" },
  { day: "17-05", name: "Anto" },
  { day: "18-05", name: "Lore" },
  { day: "18-05", name: "Nic" },
  { day: "31-05", name: "Ivo" },

  { day: "04-06", name: "Chiara" },
  { day: "25-06", name: "Berny" },

  { day: "01-07", name: "Adriano" },
  { day: "09-07", name: "Davide" },
  { day: "16-07", name: "Yudi" },
  { day: "22-07", name: "Tarci" },
  { day: "27-07", name: "Sabri" },

  { day: "24-08", name: "Clorinda" },
  { day: "30-08", name: "Remo" },

  { day: "22-09", name: "Nhauel" },
  { day: "23-09", name: "Daria" },
  { day: "25-09", name: "Chamy" },
  { day: "28-09", name: "Ric" },
  { day: "30-09", name: "Miglio" },

  { day: "06-10", name: "Stefy" },
  { day: "08-10", name: "Brian" },
  { day: "13-10", name: "Vale" },
  { day: "22-10", name: "Luigi" },

  { day: "01-11", name: "Piter" },
  { day: "06-11", name: "Mirco" },
  { day: "10-11", name: "Alessandro" },
  { day: "19-11", name: "Bobo" },
  { day: "28-11", name: "Teto" },

  { day: "11-12", name: "Alessia" },
  { day: "23-12", name: "Sandra" },
];

function getTodayBirthdays() {
  try {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const todayKey = `${day}-${month}`;

    return BIRTHDAYS.filter((item) => item.day === todayKey);
  } catch {
    return [];
  }
}

export default function StracaganassWebApp() {
  const [appScreen, setAppScreen] = useState<"home" | "agenda" | "news" | "members" | "admin" | "more">("home");
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [browserPermissionGranted, setBrowserPermissionGranted] = useState(false);
const [deviceRegistered, setDeviceRegistered] = useState(false);
const [subscriptionActive, setSubscriptionActive] = useState(false);
const [showIosHelp, setShowIosHelp] = useState(false);
  const [installPanelOpen, setInstallPanelOpen] = useState(false);
  const [checkingNotifications, setCheckingNotifications] = useState(false);
  const [verificationDone, setVerificationDone] = useState(false);
  const [notificationsPanelOpen, setNotificationsPanelOpen] = useState(false);
  const [appInstalled, setAppInstalled] = useState(false);
const [installChecked, setInstallChecked] = useState(false);
const [verificationOk, setVerificationOk] = useState(false);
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
  const [pushEnabled, setPushEnabled] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [password, setPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [membersAreaOpen, setMembersAreaOpen] = useState(false);
  const [adminSection, setAdminSection] = useState<"surveys" | "events" | "news">("surveys");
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

 useEffect(() => {
  async function initOneSignal() {
    if (typeof window === "undefined") return;

    const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
    if (!appId) return;

    try {
      await OneSignal.init({
        appId,
      });
    } catch (error) {
      console.error("Errore inizializzazione OneSignal:", error);
    }
  }

  void initOneSignal();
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

  return () => window.clearInterval(interval);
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
  const checkPushStatus = async () => {
    if (typeof window === "undefined") return;

    const permission =
      "Notification" in window ? Notification.permission : "default";

    const browserOk = permission === "granted";
    setBrowserPermissionGranted(browserOk);

    if (!browserOk) {
      setPushEnabled(false);
      setDeviceRegistered(false);
      setSubscriptionActive(false);
      localStorage.removeItem("stracapp_push_enabled");
      return;
    }

    // Stato base browser
    setPushEnabled(true);
    localStorage.setItem("stracapp_push_enabled", "true");

    // Controllo OneSignal, se disponibile
    try {
      const oneSignal = (window as any).OneSignal;

      if (oneSignal && oneSignal.User && oneSignal.User.PushSubscription) {
        const optedIn = oneSignal.User.PushSubscription.optedIn === true;
        const subscriptionId = oneSignal.User.PushSubscription.id;

        setSubscriptionActive(optedIn);
        setDeviceRegistered(Boolean(subscriptionId));
        setPushEnabled(optedIn || browserOk);
      } else {
        // fallback semplice
        setDeviceRegistered(browserOk);
        setSubscriptionActive(browserOk);
      }
    } catch (error) {
      console.error("Errore controllo stato OneSignal:", error);
      setDeviceRegistered(browserOk);
      setSubscriptionActive(browserOk);
    }
  };

  void checkPushStatus();
}, []);

  useEffect(() => {
  const interval = setInterval(() => {
    if ("Notification" in window) {
      const permission = Notification.permission;

      if (permission !== "granted") {
        setPushEnabled(false);
        localStorage.removeItem("stracapp_push_enabled");
      }
    }
  }, 5000);

  return () => clearInterval(interval);
}, []);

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

  const eventsSignature = useMemo(() => {
  return events
    .map((item) => `${item.id}:${item.date}:${item.time || ""}:${item.title}`)
    .join("|");
}, [events]);

const newsSignature = useMemo(() => {
  return news
    .map((item) => `${item.id}:${item.date}:${item.title}`)
    .join("|");
}, [news]);

useEffect(() => {
  setShowTopAlertBanner(ENABLE_TOP_ALERT_BANNER);
  setTopAlertBannerOpen(false);
}, []);
 
  useEffect(() => {
  if (bootLoading || typeof window === "undefined") return;

  const savedEventsSignature = localStorage.getItem("stracapp_seen_events_signature");
  const savedNewsSignature = localStorage.getItem("stracapp_seen_news_signature");

  if (savedEventsSignature === null) {
    localStorage.setItem("stracapp_seen_events_signature", eventsSignature);
    setHasNewEvents(false);
  } else {
    setHasNewEvents(savedEventsSignature !== eventsSignature);
  }

  if (savedNewsSignature === null) {
    localStorage.setItem("stracapp_seen_news_signature", newsSignature);
    setHasNewNews(false);
  } else {
    setHasNewNews(savedNewsSignature !== newsSignature);
  }
}, [bootLoading, eventsSignature, newsSignature]);

  useEffect(() => {
  if (bootLoading || typeof window === "undefined") return;
  if (!hasNewEvents && !hasNewNews) return;

  const timer = window.setTimeout(() => {
    localStorage.setItem("stracapp_seen_events_signature", eventsSignature);
    localStorage.setItem("stracapp_seen_news_signature", newsSignature);
    setHasNewEvents(false);
    setHasNewNews(false);
  }, 6000);

  return () => window.clearTimeout(timer);
}, [bootLoading, hasNewEvents, hasNewNews, eventsSignature, newsSignature]);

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
  if (!(typeof window !== "undefined" && "Notification" in window)) {
    alert("Browser non compatibile con le notifiche.");
    return;
  }

  setLoading(true);

  try {
    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      setPushEnabled(false);
      localStorage.removeItem("stracapp_push_enabled");
      alert("Permesso notifiche non concesso.");
      return;
    }

    await apiFetch<{ ok: true }>("/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify({
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        subscription: null
      })
    });

   const finalPermission = Notification.permission;

if (finalPermission === "granted") {
  setBrowserPermissionGranted(true);

  try {
    const oneSignal = (window as any).OneSignal;

    if (oneSignal && oneSignal.User && oneSignal.User.PushSubscription) {
      const optedIn = oneSignal.User.PushSubscription.optedIn === true;
      const subscriptionId = oneSignal.User.PushSubscription.id;

      setDeviceRegistered(Boolean(subscriptionId));
      setSubscriptionActive(optedIn);
      setPushEnabled(optedIn);
    } else {
      setDeviceRegistered(true);
      setSubscriptionActive(true);
      setPushEnabled(true);
    }
  } catch {
    setDeviceRegistered(true);
    setSubscriptionActive(true);
    setPushEnabled(true);
  }

  localStorage.setItem("stracapp_push_enabled", "true");
  alert("Notifiche attivate correttamente.");
} else {
  setBrowserPermissionGranted(false);
  setPushEnabled(false);
  setDeviceRegistered(false);
  setSubscriptionActive(false);
  localStorage.removeItem("stracapp_push_enabled");
  alert("Le notifiche non risultano attive sul browser.");
}
} catch (err) {
setPushEnabled(false);
setBrowserPermissionGranted(false);
setDeviceRegistered(false);
setSubscriptionActive(false);
localStorage.removeItem("stracapp_push_enabled");
alert(err instanceof Error ? err.message : "Errore attivazione notifiche.");
} finally {
setLoading(false);
}
};
  
const verifyNotifications = async () => {
  setCheckingNotifications(true);
  setVerificationDone(false);

  try {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermissionGranted(false);
      setDeviceRegistered(false);
      setSubscriptionActive(false);
      setPushEnabled(false);
      setVerificationOk(false);
      setVerificationDone(true);
      return;
    }

    const permission = Notification.permission;
    const browserOk = permission === "granted";

    setBrowserPermissionGranted(browserOk);

    if (!browserOk) {
      setDeviceRegistered(false);
      setSubscriptionActive(false);
      setPushEnabled(false);
      localStorage.removeItem("stracapp_push_enabled");
      setVerificationOk(false);
      setVerificationDone(true);
      return;
    }

    let registered = false;
    let subscribed = false;

    try {
      const oneSignal = (window as any).OneSignal;

      if (oneSignal && oneSignal.User && oneSignal.User.PushSubscription) {
        const optedIn = oneSignal.User.PushSubscription.optedIn === true;
        const subscriptionId = oneSignal.User.PushSubscription.id;

        registered = Boolean(subscriptionId);
        subscribed = optedIn;

        setDeviceRegistered(registered);
        setSubscriptionActive(subscribed);
        setPushEnabled(subscribed);
      } else {
        registered = true;
        subscribed = true;

        setDeviceRegistered(true);
        setSubscriptionActive(true);
        setPushEnabled(true);
      }
    } catch {
      registered = true;
      subscribed = true;

      setDeviceRegistered(true);
      setSubscriptionActive(true);
      setPushEnabled(true);
    }

    localStorage.setItem("stracapp_push_enabled", "true");

    const allOk = browserOk && registered && subscribed;
    setVerificationOk(allOk);
    setVerificationDone(true);
  } catch (err) {
    console.error(err);
    setBrowserPermissionGranted(false);
    setDeviceRegistered(false);
    setSubscriptionActive(false);
    setPushEnabled(false);
    localStorage.removeItem("stracapp_push_enabled");
    setVerificationOk(false);
    setVerificationDone(true);
  } finally {
    setCheckingNotifications(false);
  }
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
        <button type="button" className="v3-icon-button" aria-label="Notifiche" onClick={() => { setNotificationsPanelOpen(true); navigateApp("more"); }}><Bell size={21} /></button>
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
 {hasNewEvents ? (
  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <span
      style={{
        width: 14,
        height: 14,
        borderRadius: "50%",
        background: "#C92736",
        display: "inline-block",
      }}
    />
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: "#C92736",
        letterSpacing: 0.5,
      }}
    >
      NEW
    </span>
  </span>
) : null}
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
 {hasNewNews ? (
  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <span
      style={{
        width: 14,
        height: 14,
        borderRadius: "50%",
        background: "#C92736",
        display: "inline-block",
      }}
    />
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: "#C92736",
        letterSpacing: 0.5,
      }}
    >
      NEW
    </span>
  </span>
) : null}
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
  </div>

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
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 12,
          }}
        >
          <Button onClick={() => void enableNotifications()} disabled={loading || pushEnabled}>
            {loading ? <Loader2 size={16} /> : null}
            {pushEnabled ? (
              <>
                <CheckCircle size={16} /> Notifiche attive
              </>
            ) : (
              "Attiva notifiche"
            )}
          </Button>

          <Button
            variant="outline"
            onClick={() => void verifyNotifications()}
            disabled={checkingNotifications}
          >
            {checkingNotifications ? <Loader2 size={16} /> : null}
            Verifica
          </Button>
        </div>

        {!verificationDone ? (
          <div
            style={{
              marginTop: 10,
              display: "grid",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: browserPermissionGranted ? "#15803d" : "#C92736",
              }}
            >
              {browserPermissionGranted ? <CheckCircle size={14} /> : <XCircle size={14} />}
              Browser autorizzato
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: deviceRegistered ? "#15803d" : "#C92736",
              }}
            >
              {deviceRegistered ? <CheckCircle size={14} /> : <XCircle size={14} />}
              Device registrato
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: subscriptionActive ? "#15803d" : "#C92736",
              }}
            >
              {subscriptionActive ? <CheckCircle size={14} /> : <XCircle size={14} />}
              Subscription attiva
            </div>
          </div>
        ) : (
          <div
            style={{
              marginTop: 10,
              fontSize: 14,
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: verificationOk ? "#15803d" : "#b45309",
            }}
          >
            {verificationOk ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
            {verificationOk
              ? "Sistema notifiche pronto"
              : "Problema con configurazione notifiche"}
          </div>
        )}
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
      <nav className="v3-nav" aria-label="Navigazione principale">
        <div>{navigation.map(({key,label,Icon}) => <button type="button" key={key} aria-current={appScreen === key || (key === "more" && appScreen === "admin") ? "page" : undefined} onClick={() => navigateApp(key)}><Icon size={22}/><span>{label}</span></button>)}</div>
      </nav>
    </main>
  );
}
