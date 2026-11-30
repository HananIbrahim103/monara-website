import type { Metadata } from "next";
import { fontVars } from "@/lib/fonts";
import "../globals.css";

export const metadata: Metadata = { title: { default: "Monarch Admin", template: "%s · Monarch Admin" }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVars}>
      <body className="min-h-screen bg-cream-50">{children}</body>
    </html>
  );
}
