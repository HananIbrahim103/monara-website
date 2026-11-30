import Link from "next/link";
import type { User } from "@prisma/client";
import { Wordmark } from "../brand/Wordmark";
import { logout } from "@/lib/auth";
import { redirect } from "next/navigation";

const NAV: { href: string; label: string; roles?: string[] }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/enquiries", label: "Custom enquiries", roles: ["admin", "staff", "cake_maker"] },
  { href: "/admin/quotes", label: "Corporate quotes" },
  { href: "/admin/leads", label: "Leads & callbacks" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/images", label: "Image review" },
  { href: "/admin/partner", label: "Partner sync" },
  { href: "/admin/delivery", label: "Delivery" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/outbox", label: "Email & WhatsApp log" },
  { href: "/admin/settings", label: "Settings", roles: ["admin"] },
  { href: "/admin/audit", label: "Audit log", roles: ["admin"] },
];

async function signOut() {
  "use server";
  await logout();
  redirect("/admin/login");
}

export function Shell({ user, title, children, actions }: { user: User; title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="velvet-plum sticky top-0 hidden h-screen w-60 shrink-0 flex-col p-5 lg:flex">
        <Link href="/admin">
          <Wordmark className="h-9 w-auto text-logo-cream" />
        </Link>
        <nav className="mt-8 grid gap-0.5 overflow-y-auto text-sm">
          {NAV.filter((n) => !n.roles || n.roles.includes(user.role)).map((n) => (
            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-logo-cream/85 hover:bg-white/10 hover:text-logo-cream">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4 text-xs text-logo-cream/70">
          <p>{user.name ?? user.email}</p>
          <p className="uppercase tracking-wider">{user.role}</p>
          <div className="mt-3 flex gap-3">
            <Link href="/" className="underline">
              View site
            </Link>
            <form action={signOut}>
              <button className="underline">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 bg-cream-50/95 px-5 py-4 backdrop-blur sm:px-8">
          <h1 className="text-3xl">{title}</h1>
          <div className="flex items-center gap-2">{actions}</div>
          <nav className="no-scrollbar flex w-full gap-3 overflow-x-auto text-xs lg:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-full border border-cream-300 px-3 py-1.5">
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const inner = (
    <div className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-2 font-display text-4xl text-plum-700">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "plum" }) {
  const cls = { neutral: "bg-cream-200 text-ink", good: "bg-olive-100 text-olive-900", warn: "bg-[#f6e3c4] text-brass-700", bad: "bg-plum-100 text-plum-800", plum: "bg-plum-700 text-logo-cream" }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.7rem] font-medium ${cls}`}>{children}</span>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-[#fffdf8]">
      <table className="w-full text-sm">
        <thead className="border-b border-cream-300 text-left text-xs uppercase tracking-[0.12em] text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-cream-200">{children}</tbody>
      </table>
    </div>
  );
}
