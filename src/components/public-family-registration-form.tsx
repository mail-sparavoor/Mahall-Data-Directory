"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const emptyForm = {
  familyCode: "",
  familyName: "",
  headName: "",
  wardOrArea: "",
  primaryPhone: "",
  website: "",
};

export function PublicFamilyRegistrationForm() {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [checkingPhone, setCheckingPhone] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function checkPrimaryPhone() {
    setError("");
    if (!/^\d{10}$/.test(form.primaryPhone)) {
      setError("Enter a 10-digit mobile number using English digits.");
      return;
    }

    setCheckingPhone(true);
    try {
      const response = await fetch("/api/public/families/check-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryPhone: form.primaryPhone }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not verify this mobile number.");
        return;
      }
      setPhoneVerified(true);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setCheckingPhone(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phoneVerified) return;
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/public/families", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "We could not submit the family details.");
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
      setSubmitting(false);
    } catch {
      setError("Connection error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F6F5] px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-5 flex items-center gap-3 rounded-2xl border border-[#e1e6e4] bg-white p-4 shadow-sm sm:p-5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#268e7b] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold tracking-tight text-[#27332f]">
              Mahall Human Resource Directory
            </p>
            <p className="mt-0.5 text-xs tracking-[.12em] text-[#77827d]">
              FAMILY REGISTRATION
            </p>
          </div>
        </header>

        <section className="overflow-hidden rounded-2xl border border-[#e1e6e4] bg-white shadow-[0_8px_28px_rgba(15,37,32,.06)]">
          <div className="border-b border-[#e8ecea] px-5 py-6 sm:px-8 sm:py-8">
            <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-[#268e7b]">
              Join the directory
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#27332f] sm:text-3xl">
              Register your family
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#6f7975]">
              Enter your family details. The Mahall admin will review the
              registration before activating the family account.
            </p>
          </div>

          {submitted ? (
            <div className="px-5 py-10 text-center sm:px-8 sm:py-14">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#edf7f2] text-[#268e7b]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-[#27332f]">
                Registration submitted
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6f7975]">
                Your family details have been sent to the Mahall admin for
                review. The family account will be activated after verification.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6 sm:px-8 sm:py-8">
              <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                <Label htmlFor="family-website">Website</Label>
                <Input
                  id="family-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(event) => updateField("website", event.target.value)}
                />
              </div>

              {!phoneVerified ? (
                <div className="space-y-5">
                  <div>
                    <Label htmlFor="family-primary-mobile">Primary Mobile Number *</Label>
                    <Input
                      id="family-primary-mobile"
                      type="text"
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={10}
                      minLength={10}
                      pattern="[0-9]{10}"
                      placeholder="Enter 10-digit mobile number"
                      value={form.primaryPhone}
                      onChange={(event) => {
                        updateField("primaryPhone", event.target.value.replace(/\D/g, "").slice(0, 10));
                        setError("");
                      }}
                      required
                    />
                  </div>

                  {error && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  <Button type="button" className="w-full" onClick={checkPrimaryPhone} disabled={checkingPhone}>
                    {checkingPhone ? "Checking…" : "Check Mobile Number"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#176354]">Mobile number available</p>
                      <p className="mt-1 text-sm text-[#596862]">{form.primaryPhone}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setPhoneVerified(false);
                        setError("");
                      }}
                    >
                      Change Number
                    </Button>
                  </div>

                  <div>
                    <Label htmlFor="family-house-number">Mahall House Number *</Label>
                    <Input
                      id="family-house-number"
                      autoComplete="off"
                      maxLength={24}
                      placeholder="Enter Mahall house number"
                      value={form.familyCode}
                      onChange={(event) => updateField("familyCode", event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="family-name">Family Name *</Label>
                    <Input
                      id="family-name"
                      autoComplete="organization"
                      maxLength={120}
                      placeholder="Enter family name"
                      value={form.familyName}
                      onChange={(event) => updateField("familyName", event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="family-head-name">Family Head Name *</Label>
                    <Input
                      id="family-head-name"
                      autoComplete="name"
                      maxLength={120}
                      placeholder="Enter family head name"
                      value={form.headName}
                      onChange={(event) => updateField("headName", event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="family-ward">Ward *</Label>
                    <Select
                      id="family-ward"
                      value={form.wardOrArea}
                      onChange={(event) => updateField("wardOrArea", event.target.value)}
                      required
                    >
                      <option value="" disabled>Select ward</option>
                      <option value="Ward 1">Ward 1</option>
                      <option value="Ward 2">Ward 2</option>
                      <option value="Ward 3">Ward 3</option>
                      <option value="Ward 4">Ward 4</option>
                    </Select>
                  </div>

                  {error && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  <div className="border-t border-[#e8ecea] pt-5">
                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? "Submitting…" : "Submit Family Registration"}
                      {!submitting && <ArrowRight className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              )}
            </form>
          )}
        </section>

        <p className="mt-4 text-center text-xs text-[#77827d]">
          Need help? Contact your Mahall admin.
        </p>
      </div>
    </main>
  );
}
