"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  LockKeyhole,
  Phone,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ fixedMode = "FAMILY" }: { fixedMode?: "FAMILY" | "ADMIN" }) {
  const router = useRouter();
  const mode = fixedMode;
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload = mode === "FAMILY"
        ? { mode: "FAMILY", primaryPhone: primaryPhone.trim() }
        : { mode: "ADMIN", email: email.trim(), password };
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || (mode === "ADMIN" ? "/admin" : "/family"));
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className={`login-page${mode === "ADMIN" ? " login-admin" : ""}`}>
      <section className="login-story" aria-label="About the Mahall directory">
        <div className="login-story-brand flex items-center gap-3">
          <div className="login-brand-mark grid h-11 w-11 place-items-center rounded-[14px]"><Building2 className="h-5 w-5" /></div>
          <div><p className="text-sm font-semibold tracking-tight">Mahall community</p><p className="mt-0.5 text-[10px] tracking-[.14em] text-[#b4c1b5]">HUMAN RESOURCE DIRECTORY</p></div>
        </div>

        <div className="login-orbit" aria-hidden="true"><div className="login-orbit-core"><UsersRound className="h-10 w-10" /></div></div>

        <div className="login-story-content max-w-[590px]">
          <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.2em] text-[#decf9d]"><span className="h-px w-7 bg-[#d8c797]" />People are our greatest resource</p>
          <h1 className="max-w-[560px] text-[clamp(2.55rem,5vw,4.65rem)] font-medium leading-[1.04] tracking-[-.055em] text-[#f5f4eb]">
            Every talent has a place in our community.
          </h1>
          <p className="mt-6 max-w-[450px] text-[15px] leading-7 text-[#c5d0c4]">
            A shared space to connect families, discover skills, and help our community grow together.
          </p>
          <div className="mt-11 flex flex-wrap gap-x-8 gap-y-4">
            <div className="login-stat"><p className="text-[22px] font-medium tracking-tight text-white">One community</p><p className="mt-1 text-xs text-[#b4c1b5]">Connected by shared roots</p></div>
            <div className="login-stat"><p className="text-[22px] font-medium tracking-tight text-white">Many possibilities</p><p className="mt-1 text-xs text-[#b4c1b5]">Built on the skills we share</p></div>
          </div>
        </div>

        <div className="login-story-foot flex items-center justify-between gap-4 text-[11px] text-[#aebcaf]">
          <span>Growing together, for generations.</span>
          <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#d8c797]" />Private community access</span>
        </div>
      </section>

      <section className="login-form-area">
        <div className="login-form-wrap">
          <div className="mb-8">
            <p className="login-kicker text-[10px] font-semibold uppercase">{mode === "FAMILY" ? "Family portal" : "Secure workspace"}</p>
            <h2 className="mt-3 text-[32px] font-medium tracking-[-.045em] text-[#1c2c22]">{mode === "FAMILY" ? "Welcome back" : "Administrator sign in"}</h2>
            <p className="mt-2 text-sm leading-6 text-[#788178]">{mode === "FAMILY" ? "Sign in to view and manage your family directory." : "Sign in to manage the community directory."}</p>
          </div>

          <div className="login-panel p-6 sm:p-8">
            <div className="mb-7 flex items-center gap-3 border-b border-[#eeefe8] pb-5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf1e9] text-[#285847]">{mode === "FAMILY" ? <Phone className="h-[18px] w-[18px]" /> : <KeyRound className="h-[18px] w-[18px]" />}</div>
              <div><p className="text-sm font-semibold text-[#24362a]">{mode === "FAMILY" ? "Continue with your mobile" : "Administrator access"}</p><p className="mt-0.5 text-xs text-[#899188]">{mode === "FAMILY" ? "Use the primary number on your family record" : "Use your authorized account details"}</p></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {mode === "FAMILY" ? <div className="space-y-2">
                <Label htmlFor="primaryPhone" className="text-xs font-semibold text-[#36443a]">Primary mobile number</Label>
                <div className="relative"><Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879188]" /><Input id="primaryPhone" type="tel" className="h-[50px] pl-10" placeholder="e.g. 98470 11223" value={primaryPhone} onChange={(e) => setPrimaryPhone(e.target.value)} required autoComplete="tel" /></div>
                <p className="text-[11px] leading-5 text-[#899188]">Enter the phone number registered with your family.</p>
              </div> : <>
                <div className="space-y-2"><Label htmlFor="email" className="text-xs font-semibold text-[#36443a]">Admin email</Label><Input id="email" type="email" placeholder="admin@mahall.org" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></div>
                <div className="space-y-2"><Label htmlFor="password" className="text-xs font-semibold text-[#36443a]">Password</Label><Input id="password" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></div>
              </>}

              {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">{error}</div>}
              <Button type="submit" className="login-submit w-full" disabled={loading}>{loading ? "Signing in…" : mode === "FAMILY" ? "Continue to your family" : "Sign in securely"}<ArrowRight className="ml-auto h-4 w-4" /></Button>
            </form>

            <div className="login-security mt-6 flex items-start gap-3 pt-5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#728c78]" />
              <p className="text-[11px] leading-5 text-[#828b82]">Your family information is protected and visible only to authorized community members.</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 text-xs text-[#899188]">
            {mode === "FAMILY" ? <Link href="/admin-login" className="font-medium text-[#426d59] hover:text-[#153e35]">Administrator sign in <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link> : <Link href="/login" className="font-medium text-[#426d59] hover:text-[#153e35]">Family member sign in <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link>}
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#728c78]" /> Secure access</span>
          </div>
          <div className="mt-10 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[.12em] text-[#a0a69e]"><LockKeyhole className="h-3 w-3" /> Mahall Human Resource Directory</div>
        </div>
      </section>
    </main>
  );
}
