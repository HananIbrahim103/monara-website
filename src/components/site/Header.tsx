"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { NavProduct } from "@/lib/catalog";
import { formatAED } from "@/lib/money";
import { Wordmark } from "../brand/Wordmark";
import { BagIcon, ChatIcon, ChevronIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "../ui/Icons";
import { ContactPanel, OnlineIndicator } from "./Contact";
import { useSite } from "./SiteProvider";

export interface NavData {
  cats: { slug: string; name: string; children: { slug: string; name: string; isEnquiry: boolean }[] }[];
  collections: { slug: string; name: string }[];
  occasions: { slug: string; name: string; corporate: boolean; image: string | null }[];
  panels: Record<"cakes" | "flowers" | "hampers" | "bundles" | "chocolates" | "corporate", NavProduct[]>;
}

type Panel = "corporate" | "cakes" | "flowers" | "hampers" | "bundles" | "chocolates" | "custom" | "occasions" | null;

/**
 * Tiffany-style header: a large centred wordmark with the navigation beneath it.
 * On scroll the wordmark shrinks and the bar stays pinned. On the home page the header
 * sits transparently over the hero photograph until the visitor scrolls or opens a menu.
 */
export function Header({ nav }: { nav: NavData }) {
  const t = useTranslations("nav");
  const ts = useTranslations("search");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { setContactPanelOpen, contactPanelOpen, cartCount, wishlist } = useSite();
  const [open, setOpen] = useState<Panel>(null);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHome = pathname === "/";

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setOpen(null);
    setDrawer(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setSearch(false);
        setDrawer(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  const cat = (slug: string) => nav.cats.find((c) => c.slug === slug);
  const enter = (p: Panel) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(p);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  };

  const compact = scrolled;
  const overlay = isHome && !scrolled && !open && !search && !contactPanelOpen;

  const items: { key: Exclude<Panel, null> | "about"; label: string; href: string; highlight?: boolean }[] = [
    { key: "corporate", label: t("corporate"), href: "/corporate", highlight: true },
    { key: "cakes", label: t("cakes"), href: "/cakes" },
    { key: "flowers", label: t("flowers"), href: "/flowers" },
    { key: "hampers", label: t("hampers"), href: "/hampers" },
    { key: "bundles", label: t("bundles"), href: "/bundles" },
    { key: "chocolates", label: t("chocolates"), href: "/chocolates" },
    { key: "custom", label: t("custom"), href: "/custom-cake" },
    { key: "occasions", label: t("occasions"), href: "/occasions" },
    { key: "about", label: t("aboutContact"), href: "/about" },
  ];

  const otherLocale = locale === "ar" ? "en" : "ar";
  const iconBtn = `rounded-full p-2.5 transition-colors ${overlay ? "hover:bg-white/10" : "hover:bg-cream-100"}`;

  const PanelLinks = ({ title, links }: { title: string; links: { href: string; label: string; note?: string }[] }) => (
    <div className="min-w-[11rem]">
      <p className="eyebrow mb-5 text-brass-600">{title}</p>
      <ul className="grid gap-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="group inline-flex flex-col font-display text-[1.32rem] leading-snug text-olive-900 hover:text-olive-700">
              <span className="underline-offset-4 group-hover:underline">{l.label}</span>
              {l.note && <span className="mt-0.5 max-w-[15rem] font-sans text-xs leading-relaxed text-muted">{l.note}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const Products = ({ items }: { items: NavProduct[] }) =>
    items.length ? (
      <div className="ms-auto w-full max-w-[560px]">
        <p className="eyebrow mb-5 text-brass-600">{t("selectedForYou")}</p>
        <ul className="grid grid-cols-3 gap-4">
          {items.map((p) => (
            <li key={p.slug}>
              <Link href={`/product/${p.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-cream-100">
                  <Image src={p.image} alt="" fill sizes="180px" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                </div>
                <p className="mt-2.5 line-clamp-1 font-display text-[1.08rem] leading-tight text-olive-900">{p.name}</p>
                <p className="mt-0.5 text-xs text-muted">{p.fromPrice ? t("fromPrice", { price: formatAED(p.priceFils, locale) }) : formatAED(p.priceFils, locale)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const OccasionGrid = ({ title, list }: { title: string; list: NavData["occasions"] }) => (
    <div>
      <p className="eyebrow mb-5 text-brass-600">{title}</p>
      <ul className="grid grid-cols-4 gap-x-3 gap-y-5">
        {list
          .filter((o) => o.image)
          .map((o) => (
            <li key={o.slug}>
              <Link href={`/occasions/${o.slug}`} className="group block">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-cream-100">
                  <Image src={o.image!} alt="" fill sizes="140px" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                </div>
                <p className="mt-2 text-[0.92rem] text-ink group-hover:text-olive-700">{o.name}</p>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );

  const panelContent = (p: Panel) => {
    switch (p) {
      case "corporate":
        return (
          <div className="flex gap-14">
            <PanelLinks title={t("byUseCase")} links={nav.collections.slice(0, 7).map((c) => ({ href: `/collections/${c.slug}`, label: c.name }))} />
            <PanelLinks
              title={t("corporateServices")}
              links={[
                { href: "/corporate/quote", label: t("requestQuote") },
                { href: "/corporate#delivery", label: t("bulkOrders") },
                { href: "/corporate#branding", label: t("branding") },
                { href: "/corporate#procurement", label: t("procurement") },
              ]}
            />
            <Products items={nav.panels.corporate} />
          </div>
        );
      case "cakes":
      case "flowers":
      case "hampers":
      case "bundles":
      case "chocolates": {
        const c = cat(p);
        return (
          <div className="flex gap-14">
            <PanelLinks
              title={c?.name ?? ""}
              links={[
                { href: `/${p}`, label: t("shopAll", { name: c?.name ?? "" }) },
                ...(c?.children ?? []).map((ch) => ({ href: ch.isEnquiry ? "/custom-cake" : `/${p}/${ch.slug}`, label: ch.name })),
              ]}
            />
            {p === "cakes" ? (
              <PanelLinks title={t("custom")} links={[{ href: "/custom-cake", label: t("customCake"), note: t("customCakeDesc") }]} />
            ) : p === "hampers" ? (
              <PanelLinks title={t("byUseCase")} links={nav.collections.slice(0, 7).map((col) => ({ href: `/collections/${col.slug}`, label: col.name }))} />
            ) : p === "flowers" ? (
              <>
                <PanelLinks title={t("custom")} links={[{ href: "/build-a-bouquet", label: t("buildBouquet"), note: t("buildBouquetDesc") }]} />
                <PanelLinks title={t("occasions")} links={nav.occasions.filter((o) => !o.corporate).slice(0, 7).map((o) => ({ href: `/occasions/${o.slug}`, label: o.name }))} />
              </>
            ) : null}
            <Products items={nav.panels[p]} />
          </div>
        );
      }
      case "custom":
        return (
          <div className="grid grid-cols-3 gap-6">
            {[
              { href: "/custom-cake", title: t("customCake"), text: t("customCakeDesc"), cls: "velvet-plum" },
              { href: "/build-a-bouquet", title: t("buildBouquet"), text: t("buildBouquetDesc"), cls: "velvet-olive" },
              { href: "/custom-hamper", title: t("customHamper"), text: t("customHamperDesc"), cls: "velvet-plum" },
            ].map((x) => (
              <Link key={x.href} href={x.href} className={`${x.cls} group flex min-h-40 flex-col justify-end rounded-xl p-7`}>
                <span className="font-display text-3xl !text-logo-cream">{x.title}</span>
                <span className="mt-2 max-w-sm text-sm text-logo-cream/80">{x.text}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-brass-200">
                  {t("custom")} <ChevronIcon size={14} className="rtl:rotate-180" />
                </span>
              </Link>
            ))}
          </div>
        );
      case "occasions":
        return (
          <div>
            <div className="grid grid-cols-2 gap-14">
              <OccasionGrid title={t("personalOccasions")} list={nav.occasions.filter((o) => !o.corporate)} />
              <OccasionGrid title={t("corporateOccasions")} list={nav.occasions.filter((o) => o.corporate)} />
            </div>
            <Link href="/occasions" className="mt-8 inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-olive-800 hover:underline">
              {t("allOccasions")} <ChevronIcon size={14} className="rtl:rotate-180" />
            </Link>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-olive-800 focus:px-5 focus:py-3 focus:text-logo-cream">
        {t("skip")}
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,color,box-shadow] duration-500 ${
          overlay ? "on-dark bg-transparent text-logo-cream" : "bg-cream-50 text-olive-800 shadow-[0_1px_0_rgba(74,22,38,.18)]"
        }`}
        onMouseLeave={leave}
      >
        {overlay && <div className="pointer-events-none absolute inset-x-0 top-0 h-[150%] bg-gradient-to-b from-black/45 via-black/15 to-transparent" aria-hidden />}

        {/* Logo row: tools · centred wordmark · bag */}
        <div
          className={`relative mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-3 transition-[height] duration-500 sm:px-6 lg:px-10 ${
            compact ? "h-[60px]" : "h-[88px] xl:h-[132px]"
          }`}
        >
          <div className="flex items-center gap-0.5">
            <button className={`-ms-2 xl:hidden ${iconBtn}`} onClick={() => setDrawer(true)} aria-label={t("menu")} aria-expanded={drawer}>
              <MenuIcon size={22} />
            </button>
            <button className={iconBtn} onClick={() => setSearch((s) => !s)} aria-label={t("search")} aria-expanded={search}>
              <SearchIcon />
            </button>
            <Link
              href={pathname}
              locale={otherLocale}
              className={`ms-1 hidden whitespace-nowrap rounded-md border px-3 py-1.5 text-xs tracking-wide sm:block ${overlay ? "border-logo-cream/40 hover:border-logo-cream" : "border-cream-300 hover:border-olive-600"}`}
              hrefLang={otherLocale}
              lang={otherLocale}
              aria-label={t("language")}
            >
              {t("languageShort")}
            </Link>
          </div>

          <Link href="/" className="justify-self-center" aria-label="Monàra — home">
            <Wordmark className={`w-auto transition-[height] duration-500 ${compact ? "h-7 sm:h-8 xl:h-9" : "h-10 sm:h-14 xl:h-[92px]"}`} />
          </Link>

          <div className="flex items-center justify-end gap-0.5">
            <Link href="/account" className={`hidden sm:block ${iconBtn}`} aria-label={t("account")}>
              <UserIcon />
            </Link>
            <Link href="/wishlist" className={`relative hidden sm:block ${iconBtn}`} aria-label={t("wishlist")}>
              <HeartIcon />
              {wishlist.length > 0 && <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-plum-600" aria-hidden />}
            </Link>
            <Link href="/cart" className={`relative ${iconBtn}`} aria-label={`${t("cart")} (${cartCount})`}>
              <BagIcon />
              {cartCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-plum-700 px-1 text-[10px] font-medium text-logo-cream">
                  {cartCount}
                </span>
              )}
            </Link>
            <div className="relative hidden sm:block">
              <button
                data-contact-trigger
                className={iconBtn}
                onClick={() => setContactPanelOpen(!contactPanelOpen)}
                aria-expanded={contactPanelOpen}
                aria-haspopup="dialog"
                aria-label={t("contact")}
              >
                <ChatIcon size={20} />
              </button>
              <ContactPanel />
            </div>
          </div>
        </div>

        {/* Navigation row */}
        <nav className="relative hidden xl:block" aria-label="Main">
          <ul className="flex h-11 items-start justify-center gap-1 2xl:gap-2">
            {items.map((it) => {
              const hasPanel = it.key !== "about";
              const active = pathname === it.href || pathname.startsWith(it.href + "/");
              return (
                <li key={it.key} onMouseEnter={() => (hasPanel ? enter(it.key as Panel) : setOpen(null))}>
                  <div className="flex items-center">
                    <Link
                      href={it.href}
                      className={`relative whitespace-nowrap rounded-md px-3 py-1.5 text-[0.8rem] uppercase tracking-[0.13em] transition-colors ${
                        it.highlight
                          ? overlay
                            ? "border border-logo-cream/50 hover:bg-white/10"
                            : "bg-olive-700 text-logo-cream hover:bg-olive-800"
                          : active || open === it.key
                            ? "underline decoration-1 underline-offset-[10px]"
                            : overlay
                              ? "hover:underline hover:decoration-1 hover:underline-offset-[10px]"
                              : "text-ink hover:text-olive-800 hover:underline hover:decoration-1 hover:underline-offset-[10px]"
                      }`}
                      aria-current={active ? "page" : undefined}
                    >
                      {it.label}
                    </Link>
                    {hasPanel && (
                      <button
                        className="sr-only focus:not-sr-only focus:rounded focus:px-1"
                        aria-expanded={open === it.key}
                        aria-label={`${it.label} menu`}
                        onClick={() => setOpen(open === it.key ? null : (it.key as Panel))}
                      >
                        <ChevronIcon size={12} className="rotate-90" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Mega panel */}
        {open && (
          <div className="absolute inset-x-0 top-full hidden border-t border-cream-200 bg-cream-50 text-ink shadow-[0_40px_60px_-40px_rgba(51,13,26,.35)] xl:block" onMouseEnter={() => enter(open)}>
            <div className="reveal mx-auto max-w-[1240px] px-10 py-10">{panelContent(open)}</div>
          </div>
        )}

        {/* Search */}
        {search && (
          <div className="absolute inset-x-0 top-full border-t border-cream-200 bg-cream-50 px-4 py-5 text-ink shadow-lg">
            <form
              className="mx-auto flex max-w-2xl items-center gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const q = new FormData(e.currentTarget).get("q");
                router.push(`/search?q=${encodeURIComponent(String(q ?? ""))}`);
              }}
              role="search"
            >
              <SearchIcon className="text-muted" />
              <input name="q" autoFocus className="field !border-0 !bg-transparent !text-lg focus:!shadow-none" placeholder={ts("placeholder")} aria-label={t("search")} />
              <button type="button" onClick={() => setSearch(false)} className="rounded-full p-2" aria-label={t("close")}>
                <CloseIcon />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Reserve the full header height on pages without a full-bleed hero */}
      {!isHome && <div aria-hidden className="h-[88px] xl:h-[176px]" />}

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label={t("menu")}>
          <div className="absolute inset-0 bg-olive-900/40" onClick={() => setDrawer(false)} />
          <div className="reveal absolute inset-y-0 start-0 flex w-[88%] max-w-sm flex-col overflow-y-auto bg-cream-50 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4">
              <Wordmark className="h-8 w-auto text-olive-800" />
              <button onClick={() => setDrawer(false)} className="rounded-full p-2" aria-label={t("close")}>
                <CloseIcon />
              </button>
            </div>
            <div className="h-px bg-cream-200" />
            <nav className="flex-1 px-3 py-3">
              {items.map((it) => (
                <MobileItem key={it.key} label={it.label} href={it.href} highlight={it.highlight}>
                  {it.key === "corporate" && nav.collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name }))}
                  {["cakes", "flowers", "hampers", "bundles", "chocolates"].includes(it.key) &&
                    (cat(it.key)?.children ?? []).map((ch) => ({ href: ch.isEnquiry ? "/custom-cake" : `/${it.key}/${ch.slug}`, label: ch.name }))}
                  {it.key === "custom" && [
                    { href: "/custom-cake", label: t("customCake") },
                    { href: "/build-a-bouquet", label: t("buildBouquet") },
                    { href: "/custom-hamper", label: t("customHamper") },
                  ]}
                  {it.key === "occasions" && nav.occasions.map((o) => ({ href: `/occasions/${o.slug}`, label: o.name }))}
                  {it.key === "about" && [
                    { href: "/about", label: t("about") },
                    { href: "/contact", label: t("contact") },
                    { href: "/faq", label: t("faq") },
                  ]}
                </MobileItem>
              ))}
            </nav>
            <div className="h-px bg-cream-200" />
            <div className="grid gap-3 p-5">
              <div className="flex gap-2">
                <Link href="/account" className="btn btn-outline flex-1 !text-[0.7rem] text-ink">
                  <UserIcon size={16} /> {t("account")}
                </Link>
                <Link href="/wishlist" className="btn btn-outline flex-1 !text-[0.7rem] text-ink">
                  <HeartIcon size={16} /> {t("wishlist")}
                </Link>
              </div>
              <Link href={pathname} locale={otherLocale} className="btn btn-outline text-ink" lang={otherLocale}>
                {t("language")}
              </Link>
              <OnlineIndicator className="justify-center text-xs text-muted" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MobileItem({ label, href, highlight, children }: { label: string; href: string; highlight?: boolean; children: (false | { href: string; label: string }[])[] | false | { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const links = (Array.isArray(children) ? children : [children]).flat().filter(Boolean) as { href: string; label: string }[];
  return (
    <div className="border-b border-cream-200 last:border-0">
      <div className="flex items-center">
        <Link href={href} className={`flex-1 px-3 py-3.5 font-display text-xl ${highlight ? "text-olive-700" : "text-olive-900"}`}>
          {label}
        </Link>
        {links.length > 0 && (
          <button className="p-3" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${label} — submenu`}>
            <ChevronIcon className={`transition-transform ${open ? "rotate-90" : "rtl:rotate-180"}`} />
          </button>
        )}
      </div>
      {open && (
        <ul className="grid gap-1 pb-3 ps-5">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="block py-1.5 text-[0.95rem] text-muted hover:text-olive-800">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
