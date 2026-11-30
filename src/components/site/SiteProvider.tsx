"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ContactSettings } from "@/lib/settings";
import type { BusinessHours } from "@/lib/hours";

export interface SiteConfig {
  contact: ContactSettings;
  hours: BusinessHours;
  conciergeName: string;
  demoMode: boolean;
  siteUrl: string;
}

interface SiteState extends SiteConfig {
  contactPanelOpen: boolean;
  setContactPanelOpen: (b: boolean) => void;
  contactContext: { name: string; url: string } | null;
  setContactContext: (c: { name: string; url: string } | null) => void;
  cartCount: number;
  refreshCart: () => void;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
}

const Ctx = createContext<SiteState | null>(null);

const WL_KEY = "monarch.wishlist";

export function SiteProvider({ config, children }: { config: SiteConfig; children: ReactNode }) {
  const [contactPanelOpen, setContactPanelOpen] = useState(false);
  const [contactContext, setContactContext] = useState<{ name: string; url: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);

  const refreshCart = useCallback(() => {
    fetch("/api/cart?summary=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((d) => setCartCount(d.count ?? 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshCart();
    const on = () => refreshCart();
    window.addEventListener("cart:updated", on);
    try {
      setWishlist(JSON.parse(localStorage.getItem(WL_KEY) ?? "[]"));
    } catch {
      /* storage unavailable */
    }
    return () => window.removeEventListener("cart:updated", on);
  }, [refreshCart]);

  const toggleWishlist = useCallback((id: string) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(WL_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      track("wishlist_toggle", { productId: id, added: !prev.includes(id) });
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ ...config, contactPanelOpen, setContactPanelOpen, contactContext, setContactContext, cartCount, refreshCart, wishlist, toggleWishlist }),
    [config, contactPanelOpen, contactContext, cartCount, refreshCart, wishlist, toggleWishlist],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSite() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSite outside SiteProvider");
  return v;
}

/** Sets the product context for context-aware WhatsApp messages while mounted. */
export function SetContactContext({ name, path }: { name: string; path: string }) {
  const { setContactContext, siteUrl } = useSite();
  useEffect(() => {
    setContactContext({ name, url: `${siteUrl}${path}` });
    return () => setContactContext(null);
  }, [name, path, setContactContext, siteUrl]);
  return null;
}

/** First-party analytics (respects consent for non-essential events). */
export function track(name: string, props: Record<string, unknown> = {}) {
  try {
    const consent = JSON.parse(localStorage.getItem("monarch.consent") ?? "{}");
    const essential = ["checkout_started", "order_completed", "quote_submitted", "contact_click"].includes(name);
    if (!essential && !consent.analytics) return;
    const body = JSON.stringify({ name, props, path: location.pathname });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
    const w = window as unknown as { gtag?: (...a: unknown[]) => void };
    if (consent.analytics && w.gtag) w.gtag("event", name, props);
  } catch {
    /* never break UX for analytics */
  }
}
