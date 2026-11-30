/**
 * Concierge preview (Phase 1): deterministic intent extraction from a free-text request.
 * The Phase 3 AI concierge (Claude + tool use) will replace this, calling the same catalogue
 * tools — so recommendations stay grounded in real catalogue data either way.
 */
export interface Intent {
  budgetMaxFils?: number;
  quantity?: number;
  types: string[];
  collection?: string;
  occasion?: string;
  dietary?: string;
  wantsHuman: boolean;
  wantsCustomCake: boolean;
  wantsQuote: boolean;
  notes: string[];
}

export function parseIntent(text: string): Intent {
  const s = text.toLowerCase();
  const n = (re: RegExp) => {
    const m = s.match(re);
    return m ? Number(m[1].replace(/,/g, "")) : undefined;
  };
  const budget = n(/(?:under|below|less than|up to|max(?:imum)?|أقل من)\s*(?:aed|درهم)?\s*([\d,]+)/) ?? n(/aed\s*([\d,]+)\s*(?:each|per)/);
  const quantity = n(/(\d{1,5})\s*(?:hampers|gifts|gift boxes|employees|boxes|people|delegates|addresses|سلة|هدية|موظف)/);
  const types: string[] = [];
  if (/hamper|سلة|سلال/.test(s)) types.push("hamper");
  if (/flower|bouquet|rose|زهور|ورد/.test(s)) types.push("flowers");
  if (/cake|كيك/.test(s)) types.push("cake");
  if (/bundle|pair|with flowers and/.test(s)) types.push("bundle");
  const map: [RegExp, string][] = [
    [/client|appreciation|عملاء/, "client-appreciation"],
    [/welcome|onboard|delegat|ترحيب|وفد/, "employee-welcome"],
    [/vip|executive|premium|luxury|تنفيذي|كبار/, "executive-vip"],
    [/conference|speaker|مؤتمر/, "conference"],
    [/ramadan|eid|رمضان|عيد/, "ramadan-eid"],
    [/national day|اليوم الوطني/, "national-day"],
    [/christmas|festive|new year|الميلاد/, "festive"],
    [/sustainab|eco|مستدام/, "sustainable"],
    [/alcohol[- ]free|halal|خالية من الكحول|حلال/, "alcohol-free"],
    [/gourmet|ذواق/, "gourmet"],
  ];
  const collection = map.find(([re]) => re.test(s))?.[1];
  const occasion = /birthday|عيد ميلاد/.test(s) ? "birthday" : /anniversary|ذكرى/.test(s) ? "anniversary" : /thank/.test(s) ? "thank-you" : undefined;
  const notes: string[] = [];
  if (quantity && quantity >= 20) notes.push("large_order");
  if (/logo|brand|شعار/.test(s)) notes.push("branding");
  if (/address|عناوين/.test(s)) notes.push("multi_address");
  if (/allerg|nut-free|حساسية/.test(s)) notes.push("allergy");
  return {
    budgetMaxFils: budget ? budget * 100 : undefined,
    quantity,
    types,
    collection,
    occasion,
    dietary: /alcohol[- ]free|خالية من الكحول/.test(s) ? "alcohol_free" : undefined,
    wantsHuman: /speak|specialist|human|call me|person|مختص|موظف/.test(s),
    wantsCustomCake: /custom cake|كيك مخصص|theme/.test(s),
    wantsQuote: /quote|عرض سعر/.test(s) || (quantity ?? 0) >= 20,
    notes,
  };
}
