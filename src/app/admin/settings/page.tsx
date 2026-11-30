import { requireRole } from "@/lib/auth";
import { getSettings, type AllSettings } from "@/lib/settings";
import { Badge, Shell } from "@/components/admin/Shell";
import { eraseCustomerData, saveSettingsJson } from "../actions";

export const dynamic = "force-dynamic";

const HELP: Record<keyof AllSettings, string> = {
  contact: "Single source of truth for every phone/WhatsApp/email shown on the site. WhatsApp numbers: digits only with country code (e.g. 9715…). Set isPlaceholder to false once real.",
  hours: "Week map 0=Sunday … 6=Saturday → [open, close] in Asia/Dubai, or null for closed. Drives the online indicator.",
  business: "Legal name, TRN, address and bank details for invoices. vatRate 0.05 = 5% (configurable).",
  features: "demoMode shows 'sample' labels. conciergeName, enquiry response times, loyalty flag.",
  cakePricing: "Custom-cake estimate engine: tier complexity, rush fee %, displayed range, minimum.",
  delivery: "Preparation buffer for same-day slots and booking horizon (days).",
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; erased?: string }> }) {
  const user = await requireRole(["admin"]);
  const s = await getSettings();
  const sp = await searchParams;
  return (
    <Shell user={user} title="Settings">
      {sp.saved && <p className="mb-4 rounded-xl bg-olive-100 p-3 text-sm">Saved {sp.saved}.</p>}
      {sp.error && <p className="mb-4 rounded-xl bg-plum-100 p-3 text-sm">Invalid JSON in {sp.error}.</p>}
      {sp.erased && <p className="mb-4 rounded-xl bg-olive-100 p-3 text-sm">Customer data anonymised.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        {(Object.keys(HELP) as (keyof AllSettings)[]).map((k) => (
          <form key={k} action={saveSettingsJson.bind(null, k)} className="grid gap-3 rounded-2xl border border-cream-300 bg-[#fffdf8] p-5">
            <p className="font-display text-2xl capitalize">
              {k} {(s[k] as { isPlaceholder?: boolean }).isPlaceholder && <Badge tone="warn">placeholder</Badge>}
            </p>
            <p className="text-xs text-muted">{HELP[k]}</p>
            <textarea name="json" defaultValue={JSON.stringify(s[k], null, 2)} rows={14} className="field font-mono !text-xs" spellCheck={false} />
            <button className="btn btn-primary justify-self-start">Save {k}</button>
          </form>
        ))}
      </div>
      <form action={eraseCustomerData} className="mt-10 max-w-xl rounded-2xl border border-plum-200 bg-plum-100/40 p-5 text-sm">
        <p className="font-display text-2xl text-plum-700">Data erasure request (PDPL / GDPR)</p>
        <p className="mt-1 text-xs text-muted">Anonymises the customer's personal data across orders, enquiries, quotes, leads and account. Financial records keep amounts for accounting. Logged in the audit trail.</p>
        <div className="mt-3 flex gap-2">
          <input name="email" type="email" required placeholder="customer@email" className="field" />
          <button className="btn btn-plum shrink-0">Erase</button>
        </div>
      </form>
    </Shell>
  );
}
