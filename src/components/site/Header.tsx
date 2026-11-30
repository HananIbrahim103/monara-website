"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Wordmark } from "../brand/Wordmark";
import { BagIcon, ChatIcon, ChevronIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "../ui/Icons";
import { ContactPanel, OnlineIndicator } from "./Contact";
import { useSite } from "./SiteProvider";

export interface NavData {
  cats: { slug: string; name: string; children: { slug: string; name: string; isEnquiry: boolean }[] }[];
  collections: { slug: string; name: string }[];
  occasions: { slug: string; name: string; corporate: boolean }[];
}

type Panel = "corporate" | "cakes" | "flowers" | "hampers" | "bundles" | "custom" | "occasions" | null;

export function Header({ nav }: { nav: NavData }) {
  const t = useTranslations("nav");
  const tc = useTranslations("category");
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

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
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

  const items: { key: Exclude<Panel, null> | "about"; label: string; href: string; highlight?: boolean }[] = [
    { key: "corporate", label: t("corporate"), href: "/corporate", highlight: true },
    { key: "cakes", label: t("cakes"), href: "/cakes" },
    { key: "flowers", label: t("flowers"), href: "/flowers" },
    { key: "hampers", label: t("hampers"), href: "/hampers" },
    { key: "bundles", label: t("bundles"), href: "/bundles" },
    { key: "custom", label: t("custom"), href: "/custom-cake" },
    { key: "occasions", label: t("occasions"), href: "/occasions" },
    { key: "about", label: t("aboutContact"), href: "/about" },
  ];

  const budgets = ["u150", "150-300", "300-600", "600-1500", "vip"];
  const otherLocale = locale === "ar" ? "en" : "ar";

  const PanelLinks = ({ title, links }: { title: string; links: { href: string; label: string; note?: string }[] }) => (
    <div>
      <p className="eyebrow mb-4 text-brass-600">{title}</p>
      <ul className="grid gap-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group inline-flex flex-col text-[0.97rem] text-ink hover:text-plum-700">
              <span className="underline-offset-4 group-hover:underline">{l.label}</span>
              {l.note && <span className="text-xs text-muted">{l.note}</span>}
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
          <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-12">
            <PanelLinks title={t("byUseCase")} links={nav.collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name }))} />
            <PanelLinks
              title={t("corporateServices")}
              links={[
                { href: "/corporate/quote", label: t("requestQuote") },
                { href: "/corporate#delivery", label: t("bulkOrders") },
                { href: "/corporate#branding", label: t("branding") },
                { href: "/corporate#procurement", label: t("procurement") },
              ]}
            />
            <div className="velvet-olive arch-soft flex flex-col justify-end p-7">
              <p className="eyebrow text-brass-200">{t("corporate")}</p>
              <p className="mt-2 font-display text-2xl leading-tight !text-logo-cream">{t("requestQuote")}</p>
              <Link href="/corporate/quote" className="btn btn-cream mt-5 self-start">
                {t("requestQuote")}
              </Link>
            </div>
          </div>
        );
      case "cakes":
      case "flowers":
      case "hampers":
      case "bundles": {
        const c = cat(p);
        return (
          <div className="grid grid-cols-3 gap-12">
            <PanelLinks
              title={c?.name ?? ""}
              links={[
                { href: `/${p}`, label: t("shopAll", { name: c?.name ?? "" }) },
                ...(c?.children ?? []).map((ch) => ({ href: ch.isEnquiry ? "/custom-cake" : `/${p}/${ch.slug}`, label: ch.name })),
              ]}
            />
            <PanelLinks title={t("byBudget")} links={budgets.map((b) => ({ href: `/${p}?budget=${b}`, label: tc(`budgets.${b}`) }))} />
            {p === "cakes" ? (
              <PanelLinks title={t("custom")} links={[{ href: "/custom-cake", label: t("customCake"), note: t("customCakeDesc") }]} />
            ) : p === "hampers" ? (
              <PanelLinks title={t("byUseCase")} links={nav.collections.slice(0, 7).map((col) => ({ href: `/collections/${col.slug}`, label: col.name }))} />
            ) : (
              <PanelLinks title={t("occasions")} links={nav.occasions.filter((o) => !o.corporate).slice(0, 7).map((o) => ({ href: `/occasions/${o.slug}`, label: o.name }))} />
            )}
          </div>
        );
      }
      case "custom":
        return (
          <div className="grid grid-cols-2 gap-6">
            {[
              { href: "/custom-cake", title: t("customCake"), text: t("customCakeDesc"), cls: "velvet-plum" },
              { href: "/custom-hamper", title: t("customHamper"), text: t("customHamperDesc"), cls: "velvet-olive" },
            ].map((x) => (
              <Link key={x.href} href={x.href} className={`${x.cls} group flex min-h-40 flex-col justify-end rounded-2xl p-7`}>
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
          <div className="grid grid-cols-2 gap-12">
            <PanelLinks title={t("personalOccasions")} links={nav.occasions.filter((o) => !o.corporate).map((o) => ({ href: `/occasions/${o.slug}`, label: o.name }))} />
            <PanelLinks title={t("corporateOccasions")} links={nav.occasions.filter((o) => o.corporate).map((o) => ({ href: `/occasions/${o.slug}`, label: o.name }))} />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-plum-700 focus:px-5 focus:py-3 focus:text-logo-cream">
        {t("skip")}
      </a>
      <header
        className={`sticky top-0 z-50 transition-[background,box-shadow] duration-500 ${scrolled || open ? "bg-cream-50/95 shadow-[0_1px_0_rgba(138,106,58,.25)] backdrop-blur" : "bg-cream-50"}`}
        onMouseLeave={leave}
      >
        <div className="mx-auto flex h-[var(--header-h)] max-w-[1440px] items-center gap-2 px-3 sm:gap-4 sm:px-6 lg:px-10">
          <button className="-ms-2 rounded-full p-2 xl:hidden" onClick={() => setDrawer(true)} aria-label={t("menu")} aria-expanded={drawer}>
            <MenuIcon size={22} />
          </button>
          <Link href="/" className="shrink-0 text-plum-700" aria-label="Monarch — home">
            <Wordmark className="h-8 w-auto sm:h-10" />
          </Link>

          <nav className="mx-auto hidden xl:block" aria-label="Main">
            <ul className="flex items-center gap-0.5 2xl:gap-1.5">
              {items.map((it) => {
                const hasPanel = it.key !== "about";
                const active = pathname === it.href || pathname.startsWith(it.href + "/");
                return (
                  <li key={it.key} onMouseEnter={() => (hasPanel ? enter(it.key as Panel) : setOpen(null))}>
                    <div className="flex items-center">
                      <Link
                        href={it.href}
                        className={`relative whitespace-nowrap rounded-full px-2.5 py-2 text-[0.74rem] uppercase tracking-[0.11em] transition-colors 2xl:px-3 2xl:text-[0.78rem] ${
                          it.highlight ? "bg-olive-700 text-logo-cream hover:bg-olive-800" : active ? "text-plum-700" : "text-ink hover:text-plum-700"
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

          <div className="ms-auto flex items-center gap-0.5 xl:ms-0">
            <button className="rounded-full p-2.5 hover:bg-cream-100" onClick={() => setSearch((s) => !s)} aria-label={t("search")} aria-expanded={search}>
              <SearchIcon />
            </button>
            <Link href="/account" className="hidden rounded-full p-2.5 hover:bg-cream-100 sm:block" aria-label={t("account")}>
              <UserIcon />
            </Link>
            <Link href="/wishlist" className="relative hidden rounded-full p-2.5 hover:bg-cream-100 sm:block" aria-label={t("wishlist")}>
              <HeartIcon />
              {wishlist.length > 0 && <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-plum-600" aria-hidden />}
            </Link>
            <Link href="/cart" className="relative rounded-full p-2.5 hover:bg-cream-100" aria-label={`${t("cart")} (${cartCount})`}>
              <BagIcon />
              {cartCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-plum-700 px-1 text-[10px] font-medium text-logo-cream">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              href={pathname}
              locale={otherLocale}
              className="ms-1 hidden whitespace-nowrap rounded-full border border-cream-300 px-3 py-1.5 text-xs tracking-wide hover:border-brass-500 sm:block"
              hrefLang={otherLocale}
              lang={otherLocale}
              aria-label={t("language")}
            >
              {t("languageShort")}
            </Link>
            <div className="relative ms-1">
              <button
                data-contact-trigger
                className="btn btn-primary !min-h-0 !p-2.5 !text-[0.72rem] sm:!px-4"
                onClick={() => setContactPanelOpen(!contactPanelOpen)}
                aria-expanded={contactPanelOpen}
                aria-haspopup="dialog"
                aria-label={t("contact")}
              >
                <ChatIcon size={18} className="sm:hidden" />
                <span className="hidden sm:inline">{t("contact")}</span>
              </button>
              <ContactPanel />
            </div>
          </div>
        </div>

        {/* Mega panel */}
        {open && (
          <div className="absolute inset-x-0 top-full hidden border-t border-cream-200 bg-cream-50 shadow-[0_40px_60px_-40px_rgba(51,13,26,.35)] xl:block" onMouseEnter={() => enter(open)}>
            <div className="reveal mx-auto max-w-[1200px] px-10 py-10">{panelContent(open)}</div>
            <div className="hairline" />
          </div>
        )}

        {/* Search */}
        {search && (
          <div className="absolute inset-x-0 top-full border-t border-cream-200 bg-cream-50 px-4 py-5 shadow-lg">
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

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label={t("menu")}>
          <div className="absolute inset-0 bg-plum-950/40" onClick={() => setDrawer(false)} />
          <div className="reveal absolute inset-y-0 start-0 flex w-[88%] max-w-sm flex-col overflow-y-auto bg-cream-50 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4">
              <Wordmark className="h-8 w-auto text-plum-700" />
              <button onClick={() => setDrawer(false)} className="rounded-full p-2" aria-label={t("close")}>
                <CloseIcon />
              </button>
            </div>
            <div className="hairline" />
            <nav className="flex-1 px-3 py-3">
              {items.map((it) => (
                <MobileItem key={it.key} label={it.label} href={it.href} highlight={it.highlight}>
                  {it.key === "corporate" && nav.collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name }))}
                  {["cakes", "flowers", "hampers", "bundles"].includes(it.key) &&
                    (cat(it.key)?.children ?? []).map((ch) => ({ href: ch.isEnquiry ? "/custom-cake" : `/${it.key}/${ch.slug}`, label: ch.name }))}
                  {it.key === "custom" && [
                    { href: "/custom-cake", label: t("customCake") },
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
            <div className="hairline" />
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
        <Link href={href} className={`flex-1 px-3 py-3.5 font-display text-xl ${highlight ? "text-olive-800" : "text-plum-700"}`}>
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
              <Link href={l.href} className="block py-1.5 text-[0.95rem] text-muted hover:text-plum-700">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
