/**
 * Authentication: email + password (bcrypt) and magic-link tokens; DB-backed sessions.
 * Session cookie holds a random token; only its SHA-256 hash is stored (stolen DB ≠ live sessions).
 * Least privilege via role checks on every admin page/action.
 */
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";

const COOKIE = "monarch_session";
const TTL_DAYS = 14;
const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export const STAFF_ROLES: Role[] = ["admin", "staff", "cake_maker"];

export async function login(email: string, password: string, userAgent?: string) {
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user?.passwordHash || user.deletedAt) return null;
  if (!(await bcrypt.compare(password, user.passwordHash))) return null;
  await createSession(user.id, userAgent);
  return user;
}

export async function createSession(userId: string, userAgent?: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  await db.session.create({ data: { id: hash(token), userId, userAgent: userAgent?.slice(0, 200), expiresAt: new Date(Date.now() + TTL_DAYS * 86_400_000) } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86_400 });
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { id: hash(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.deletedAt) return null;
  return s.user;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hash(token) } });
  jar.delete(COOKIE);
}

/** Use at the top of every admin page and server action. */
export async function requireRole(roles: Role[] = ["admin", "staff"]) {
  const u = await currentUser();
  if (!u) redirect("/admin/login");
  if (!roles.includes(u.role)) redirect("/admin?denied=1");
  return u;
}

export async function createMagicLink(email: string) {
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user) return null;
  const token = crypto.randomBytes(32).toString("base64url");
  await db.magicLinkToken.create({ data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + 15 * 60_000) } });
  return { user, token };
}

export async function consumeMagicLink(token: string) {
  const row = await db.magicLinkToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return null;
  await db.magicLinkToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
  await createSession(row.userId);
  return row.userId;
}
