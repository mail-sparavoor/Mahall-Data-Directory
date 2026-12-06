"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  KeyRound,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function LoginForm({
  fixedMode = "FAMILY",
}: {
  fixedMode?: "FAMILY" | "ADMIN";
}) {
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
      const payload =
        mode === "FAMILY"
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
    <Card className="w-full max-w-md border-slate-200 bg-white">
      <CardHeader className="pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#064E3B] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-lg">
              Mahall Human Resource Directory
            </CardTitle>
            <p className="text-xs text-slate-500">
              Authorized Family &amp; Administration Portal
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "FAMILY" ? (
            <>
              <div>
                <Label htmlFor="primaryPhone">Primary Mobile Number</Label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <Input
                    id="primaryPhone"
                    type="tel"
                    className="pl-9"
                    placeholder="e.g. 9847011223 or +91 98470 11223"
                    value={primaryPhone}
                    onChange={(e) => setPrimaryPhone(e.target.value)}
                    required
                    autoComplete="tel"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="email">Admin Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@mahall.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            <KeyRound className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
