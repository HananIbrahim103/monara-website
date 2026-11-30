import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Shell } from "@/components/admin/Shell";
import { addBlackout, removeBlackout, saveZone } from "../actions";

export const dynamic = "force-dynamic";

export default async function DeliveryAdmin() {
  const user = await requireRole();
  const [zones, blackouts] = await Promise.all([
    db.deliveryZone.findMany({ include: { slots: true }, orderBy: { emirate: "asc" } }),
    db.blackoutDate.findMany({ orderBy: { date: "asc" } }),
  ]);
  return (
    <Shell user={user} title="Delivery zones, cutoffs & blackout dates">
      <div className="grid gap-5 lg:grid-cols-2">
        {zones.map((z) => (
          <form key={z.id} action={saveZone.bind(null, z.id)} className="grid gap-3 rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 text-sm sm:grid-cols-3">
            <p className="font-display text-2xl text-plum-700 sm:col-span-3">
              {z.name} {z.isPlaceholder && <Badge tone="warn">sample values</Badge>}
            </p>
            <label>
              <span className="label">Fee (AED)</span>
              <input name="fee" type="number" step="0.01" defaultValue={z.feeFils / 100} className="field" />
            </label>
            <label>
              <span className="label">Free over (AED)</span>
              <input name="freeOver" type="number" step="0.01" defaultValue={z.freeOverFils ? z.freeOverFils / 100 : ""} className="field" />
            </label>
            <label>
              <span className="label">Same-day cutoff</span>
              <input name="cutoff" defaultValue={z.sameDayCutoff ?? ""} placeholder="HH:mm or blank" className="field" />
            </label>
            <label>
              <span className="label">Min lead (h)</span>
              <input name="minLeadHours" type="number" defaultValue={z.minLeadHours} className="field" />
            </label>
            <label>
              <span className="label">Daily capacity</span>
              <input name="capacity" type="number" defaultValue={z.dailyCapacity ?? ""} className="field" />
            </label>
            <div className="grid content-end gap-1">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="active" defaultChecked={z.active} /> active
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="isPlaceholder" defaultChecked={z.isPlaceholder} /> sample values
              </label>
            </div>
            <p className="text-xs text-muted sm:col-span-3">Slots: {z.slots.map((s) => `${s.label} (cap ${s.capacity ?? "∞"})`).join(" · ")}</p>
            <button className="btn btn-primary sm:col-span-3 sm:justify-self-start">Save {z.name}</button>
          </form>
        ))}
      </div>
      <section className="mt-10 max-w-2xl">
        <h2 className="mb-3 text-2xl">Blackout dates</h2>
        <ul className="grid gap-2 text-sm">
          {blackouts.map((b) => (
            <li key={b.id} className="flex items-center justify-between rounded-xl border border-cream-300 bg-[#fffdf8] px-4 py-2">
              <span>
                {b.date.toISOString().slice(0, 10)} · {b.emirate ?? "all emirates"} · {b.reason}
              </span>
              <form action={removeBlackout.bind(null, b.id)}>
                <button className="text-xs underline">remove</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addBlackout} className="mt-3 flex flex-wrap gap-2 text-sm">
          <input name="date" type="date" required className="field !w-44" />
          <select name="emirate" className="field !w-40">
            <option value="">All emirates</option>
            {zones.map((z) => (
              <option key={z.id} value={z.emirate}>
                {z.name}
              </option>
            ))}
          </select>
          <input name="reason" placeholder="Reason" className="field !w-56" />
          <button className="btn btn-outline !min-h-10 text-ink">Add</button>
        </form>
      </section>
    </Shell>
  );
}
