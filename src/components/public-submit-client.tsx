"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Home,
  Phone,
  UserPlus,
} from "lucide-react";
import { MemberForm, type MasterDataBundle } from "@/components/member-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface VerifiedFamily {
  familyName: string;
  headName: string;
  wardOrArea: string | null;
}

export function PublicSubmitClient({
  masterData,
  mahallName,
}: {
  masterData: MasterDataBundle;
  mahallName: string;
}) {
  const [step, setStep] = useState<"VERIFY" | "CONFIRM" | "FORM" | "SUCCESS">(
    "VERIFY"
  );
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedFamily, setVerifiedFamily] = useState<VerifiedFamily | null>(
    null
  );
  const [submissionToken, setSubmissionToken] = useState<string | null>(null);
  const [submittedNames, setSubmittedNames] = useState<string[]>([]);
  const [spouseContext, setSpouseContext] = useState<{
    spouseOfId: string;
    spouseOfName: string;
    defaultGender: "MALE" | "FEMALE";
  } | null>(null);
  const [formKey, setFormKey] = useState(0);

  async function handleVerifyFamily(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setVerifying(true);

    try {
      const res = await fetch("/api/public/verify-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryPhone: primaryPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify family.");
        setVerifying(false);
        return;
      }

      setVerifiedFamily(data.family);
      setSubmissionToken(data.submissionToken);
      setStep("CONFIRM");
      setVerifying(false);
    } catch {
      setError("Network error while verifying primary number.");
      setVerifying(false);
    }
  }

  function resetFamily() {
    setVerifiedFamily(null);
    setSubmissionToken(null);
    setPrimaryPhone("");
    setSpouseContext(null);
    setSubmittedNames([]);
    setError(null);
    setStep("VERIFY");
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-6 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {mahallName}
              </h1>
              <p className="text-xs text-slate-500">
                Public Family Member Data Submission
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="text-xs font-medium text-[#064E3B] hover:underline"
          >
            Family / Admin Sign In →
          </Link>
        </header>

        {/* Step 1: Enter Family Primary Phone Number */}
        {step === "VERIFY" && (
          <Card className="max-w-lg mx-auto">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-lg">
                Step 1: Verify Your Family
              </CardTitle>
              <p className="text-sm text-slate-600">
                Enter your family&apos;s registered primary mobile number first
                to confirm your family before adding member details.
              </p>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleVerifyFamily} className="space-y-4">
                <div>
                  <Label htmlFor="publicPrimaryPhone">
                    Family Primary Mobile Number *
                  </Label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <Input
                      id="publicPrimaryPhone"
                      type="tel"
                      className="pl-9"
                      placeholder="e.g. 9847011223 or +91 98470 11223"
                      value={primaryPhone}
                      onChange={(e) => setPrimaryPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={verifying}>
                  {verifying ? "Checking..." : "Verify Family"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Step 1b: Confirm Found Family */}
        {step === "CONFIRM" && verifiedFamily && (
          <Card className="max-w-lg mx-auto">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Home className="h-5 w-5 text-[#064E3B]" />
                Confirm Your Family
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
                <p className="text-xs uppercase font-semibold tracking-wide text-[#064E3B]">
                  Registered Family Found
                </p>
                <p className="text-lg font-semibold text-slate-900">
                  {verifiedFamily.familyName}
                </p>
                <p className="text-sm text-slate-700">
                  Family Head:{" "}
                  <span className="font-medium">{verifiedFamily.headName}</span>
                </p>
                {verifiedFamily.wardOrArea && (
                  <p className="text-xs text-slate-600">
                    {verifiedFamily.wardOrArea}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetFamily}
                  className="sm:flex-1"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Change Number
                </Button>
                <Button
                  type="button"
                  onClick={() => setStep("FORM")}
                  className="sm:flex-1"
                >
                  <UserPlus className="h-4 w-4" />
                  Confirm &amp; Fill Member Data
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Member Data Entry Form */}
        {step === "FORM" && verifiedFamily && submissionToken && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
              <div className="text-sm">
                <span className="text-slate-600">Submitting member for: </span>
                <strong className="text-[#064E3B]">
                  {verifiedFamily.familyName}
                </strong>{" "}
                <span className="text-slate-600">
                  (Head: {verifiedFamily.headName})
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFamily}
              >
                Change Family
              </Button>
            </div>

            <MemberForm
              key={formKey}
              role="FAMILY_HEAD"
              masterData={masterData}
              familyLabel={`${verifiedFamily.familyName} (${verifiedFamily.headName})`}
              redirectAfterSave="/submit"
              customSubmitEndpoint="/api/public/members"
              submissionToken={submissionToken}
              spouseContext={spouseContext}
              hideDraftButton
              hideCancelButton
              multiStep
              onAddSpouseNext={(member) => {
                setSubmittedNames((prev) => [...prev, member.fullName]);
                setSpouseContext({
                  spouseOfId: member.id,
                  spouseOfName: member.fullName,
                  defaultGender:
                    member.gender === "FEMALE" ? "MALE" : "FEMALE",
                });
                setFormKey((k) => k + 1);
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              onSuccess={(data) => {
                const name = data.member?.fullName || "Member";
                setSubmittedNames((prev) => [...prev, name]);
                setSpouseContext(null);
                setStep("SUCCESS");
              }}
            />
          </div>
        )}

        {/* Step 3: Success Screen */}
        {step === "SUCCESS" && verifiedFamily && (
          <Card className="max-w-lg mx-auto">
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#064E3B]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-slate-900">
                  Member Details Submitted
                </h2>
                <p className="text-sm text-slate-600">
                  <strong>
                    {submittedNames.length > 0
                      ? submittedNames.join(" & ")
                      : "Member"}
                  </strong>{" "}
                  {submittedNames.length > 1 ? "have" : "has"} been submitted
                  for <strong>{verifiedFamily.familyName}</strong> and{" "}
                  {submittedNames.length > 1 ? "are" : "is"} pending review by
                  the Mahall administration.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-2 justify-center">
                <Button
                  type="button"
                  onClick={() => {
                    setSubmittedNames([]);
                    setSpouseContext(null);
                    setFormKey((k) => k + 1);
                    setStep("FORM");
                  }}
                >
                  <UserPlus className="h-4 w-4" />
                  Add Another Member
                </Button>
                <Button type="button" variant="outline" onClick={resetFamily}>
                  Switch Family
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
