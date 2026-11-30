import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { login } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { Wordmark } from "@/components/brand/Wordmark";

async function doLogin(fd: FormData) {
  "use server";
  const email = String(fd.get("email") ?? "");
  const ua = (await headers()).get("user-agent") ?? undefined;
  const u = await login(email, String(fd.get("password") ?? ""), ua);
  await audit(email, u ? "login" : "login_failed", "User", u?.id);
  if (!u || !["admin", "staff", "cake_maker"].includes(u.role)) redirect("/admin/login?error=1");
  redirect(u.role === "cake_maker" ? "/admin/enquiries" : "/admin");
}

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="velvet-olive flex min-h-screen items-center justify-center p-4">
      <form action={doLogin} className="w-full max-w-sm rounded-[24px] bg-cream-50 p-8 shadow-2xl">
        <Wordmark className="mx-auto h-12 w-auto text-plum-700" />
        <p className="eyebrow mt-4 text-center text-brass-600">Admin</p>
        <label className="mt-8 block">
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="username" className="field" />
        </label>
        <label className="mt-4 block">
          <span className="label">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className="field" />
        </label>
        {error && <p className="mt-4 text-sm text-[#9b2c2c]">Invalid credentials.</p>}
        <button className="btn btn-primary mt-6 w-full">Sign in</button>
      </form>
    </main>
  );
}
