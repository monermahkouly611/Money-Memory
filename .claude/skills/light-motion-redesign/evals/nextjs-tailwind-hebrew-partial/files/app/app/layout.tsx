import type { Metadata } from "next";
import { Assistant } from "next/font/google";
import "./globals.css";

const assistant = Assistant({ subsets: ["hebrew", "latin"], variable: "--font-assistant" });

export const metadata: Metadata = { title: "שומר · ניהול משמרות לעסקים קטנים" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={assistant.variable}>
      <body className="font-[family-name:var(--font-assistant)] text-slate-800">{children}</body>
    </html>
  );
}
