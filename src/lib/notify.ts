import { getSettings } from "./settings";
import { layout, rowsTable, sendEmail } from "./email";

/** Internal staff notification (email). WhatsApp staff alerts can be added via lib/whatsapp. */
export async function notifyStaff(subject: string, rows: [string, unknown][], extraHtml = "") {
  const s = await getSettings();
  const to = process.env.STAFF_NOTIFY_EMAIL ?? s.contact.email;
  await sendEmail({ to, subject: `[Monarch] ${subject}`, html: layout({ title: subject, body: rowsTable(rows) + extraHtml }) });
}
