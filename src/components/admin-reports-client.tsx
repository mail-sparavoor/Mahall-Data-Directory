"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function AdminReportsClient({
  jobCategories,
  skills,
  languages,
  totalFamilies,
  totalMembers,
}: {
  jobCategories: Array<{ id: string; name: string }>;
  skills: Array<{ id: string; name: string }>;
  languages: Array<{ id: string; name: string }>;
  totalFamilies: number;
  totalMembers: number;
}) {
  const [status, setStatus] = useState("APPROVED");
  const [occupationType, setOccupationType] = useState("");
  const [jobCategory, setJobCategory] = useState("");
  const [skill, setSkill] = useState("");
  const [language, setLanguage] = useState("");
  const [location, setLocation] = useState("");
  const [outsideKerala, setOutsideKerala] = useState(false);

  const sp = new URLSearchParams();
  if (status) sp.set("status", status);
  if (occupationType) sp.set("occupationType", occupationType);
  if (jobCategory) sp.set("jobCategory", jobCategory);
  if (skill) sp.set("skill", skill);
  if (language) sp.set("language", language);
  if (location.trim()) sp.set("location", location.trim());
  if (outsideKerala) sp.set("outsideKerala", "true");
  const qs = sp.toString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Reports &amp; Export
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Export filtered member directory records and family completion status
          to Excel (.xlsx) or CSV.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#064E3B]" />
              Member Directory Export ({totalMembers} members)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Approval Status</Label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="APPROVED">Approved Only</option>
                  <option value="PENDING">Pending Review</option>
                  <option value="DRAFT">Drafts</option>
                </Select>
              </div>
              <div>
                <Label>Occupation Status</Label>
                <Select
                  value={occupationType}
                  onChange={(e) => setOccupationType(e.target.value)}
                >
                  <option value="">All</option>
                  <option value="WORKING">Working</option>
                  <option value="STUDYING">Studying</option>
                  <option value="BOTH">Both</option>
                  <option value="NEITHER">Unemployed / Other</option>
                </Select>
              </div>
              <div>
                <Label>Job Category</Label>
                <Select
                  value={jobCategory}
                  onChange={(e) => setJobCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {jobCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Skill</Label>
                <Select
                  value={skill}
                  onChange={(e) => setSkill(e.target.value)}
                >
                  <option value="">All Skills</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Language</Label>
                <Select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="">All Languages</option>
                  {languages.map((l) => (
                    <option key={l.id} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Location Filter</Label>
                <Input
                  placeholder="e.g. Dubai, Kochi"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#064E3B]"
                checked={outsideKerala}
                onChange={(e) => setOutsideKerala(e.target.checked)}
              />
              Only members working outside Kerala
            </label>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
              <a
                href={`/api/reports/export?format=xlsx&type=members&${qs}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-medium text-white hover:bg-[#053f30]"
              >
                <Download className="h-4 w-4" />
                Download Excel (.xlsx)
              </a>
              <a
                href={`/api/reports/export?format=csv&type=members&${qs}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Download CSV (.csv)
              </a>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#064E3B]" />
              Family Data Completion Report ({totalFamilies} families)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <p className="text-sm text-slate-600">
              Includes Family Code, Family Name, Head Name, Ward, Member Counts
              (Approved, Pending, Draft), and Completion Status for follow-up.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="/api/reports/export?format=xlsx&type=families"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-medium text-white hover:bg-[#053f30]"
              >
                <Download className="h-4 w-4" />
                Download Excel (.xlsx)
              </a>
              <a
                href="/api/reports/export?format=csv&type=families"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Download CSV (.csv)
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
