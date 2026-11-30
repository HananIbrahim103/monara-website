/** Business-hours helpers (drives the "We're online / reply within X" indicator). */
import { dubaiParts, hhmmToMin } from "./delivery";

export interface BusinessHours {
  /** 0 = Sunday … 6 = Saturday → [open, close] "HH:mm" or null (closed) */
  week: Record<string, [string, string] | null>;
  replyWithinMinutesOnline: number;
  replyNextDayNote?: string;
}

export function onlineStatus(now: Date, hours: BusinessHours) {
  const { minutes } = dubaiParts(now);
  const dow = new Date(now.getTime() + 4 * 3_600_000).getUTCDay();
  const today = hours.week[String(dow)];
  if (today) {
    const [o, c] = today;
    if (minutes >= hhmmToMin(o) && minutes < hhmmToMin(c)) {
      return { online: true as const, replyWithinMinutes: hours.replyWithinMinutesOnline };
    }
  }
  // Find next opening
  for (let i = 0; i < 8; i++) {
    const d = (dow + i) % 7;
    const h = hours.week[String(d)];
    if (!h) continue;
    if (i === 0 && minutes >= hhmmToMin(h[0])) continue;
    return { online: false as const, nextOpenDay: d, nextOpenTime: h[0], sameDay: i === 0 };
  }
  return { online: false as const };
}
