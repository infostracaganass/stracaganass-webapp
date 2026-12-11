import "./globals.css";
import { DM_Sans } from "next/font/google";
const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--straca-font" });
import type { Metadata } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "StracApp",
  description: "Eventi, notizie e link utili a portata di mano.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className={dmSans.variable}>
        {children}
        <SpeedInsights />
        <Analytics />

      </body>
    </html>
  );
}
