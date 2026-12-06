"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Table as TableIcon,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { BLOOD_GROUPS } from "@/lib/validators";
import { sanitizePhoneForWhatsApp } from "@/lib/utils";
import type { MasterDataBundle } from "@/components/member-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MemberStatusBadge } from "@/components/status-badge";
import type { MemberStatus, OccupationType } from "@prisma/client";

export interface DirectoryMemberItem {
  id: string;
  fullName: string;
  gender: string;
  bloodGroup: string | null;
  whatsappNumber: string | null;
  mobileNumber: string | null;
  occupationType: OccupationType;
  primaryProfession: string | null;
  primaryJobCategory: string | null;
  primaryOrganization: string | null;
  primaryJobLocation: string | null;
  isOutsideKerala: boolean;
  totalExperienceYears: number | null;
  status: MemberStatus;
  family: {
    id: string;
    familyCode: string;
    familyName: string;
    wardOrArea: string | null;
  };
  educations: Array<{
    id: string;
    educationTypeName: string;
    courseName: string;
    specialisation: string | null;
    institutionName: string | null;
    qualificationStatus: string;
  }>;
  skills: Array<{
    id: string;
    expertiseLevel: string | null;
    skill: {
      id: string;
      name: string;
      skillCategory: { name: string };
    };
  }>;
  languages: Array<{
    id: string;
    language: { id: string; name: string };
  }>;
}

export interface DirectoryInitialFilters {
  q: string;
  profession: string;
  jobCategory: string;
  educationType: string;
  course: string;
  specialisation: string;
  institution: string;
  skill: string;
  skillCategory: string;
  language: string;
  location: string;
  outsideKerala: boolean;
  bloodGroup: string;
  occupationType: string;
  experienceBucket: string;
  status: string;
  page: number;
}

interface AdminDirectoryClientProps {
  initialData: {
    items: DirectoryMemberItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  initialFilters: DirectoryInitialFilters;
  masterData: MasterDataBundle;
  contactSettings: {
    allowWhatsappContact: boolean;
    allowPhoneContact: boolean;
  };
}

export function AdminDirectoryClient({
  initialData,
  initialFilters,
  masterData,
  contactSettings,
}: AdminDirectoryClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<DirectoryInitialFilters>(initialFilters);
  const [showFilters, setShowFilters] = useState(
    Boolean(
      initialFilters.profession ||
        initialFilters.jobCategory ||
        initialFilters.educationType ||
        initialFilters.course ||
        initialFilters.specialisation ||
        initialFilters.skill ||
        initialFilters.skillCategory ||
        initialFilters.language ||
        initialFilters.location ||
        initialFilters.outsideKerala ||
        initialFilters.bloodGroup ||
        initialFilters.occupationType ||
        initialFilters.experienceBucket
    )
  );
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  function buildQueryString(next: DirectoryInitialFilters) {
    const sp = new URLSearchParams();
    if (next.q.trim()) sp.set("q", next.q.trim());
    if (next.profession) sp.set("profession", next.profession);
    if (next.jobCategory) sp.set("jobCategory", next.jobCategory);
    if (next.educationType) sp.set("educationType", next.educationType);
    if (next.course) sp.set("course", next.course);
    if (next.specialisation) sp.set("specialisation", next.specialisation);
    if (next.institution) sp.set("institution", next.institution);
    if (next.skill) sp.set("skill", next.skill);
    if (next.skillCategory) sp.set("skillCategory", next.skillCategory);
    if (next.language) sp.set("language", next.language);
    if (next.location) sp.set("location", next.location);
    if (next.outsideKerala) sp.set("outsideKerala", "true");
    if (next.bloodGroup) sp.set("bloodGroup", next.bloodGroup);
    if (next.occupationType) sp.set("occupationType", next.occupationType);
    if (next.experienceBucket) sp.set("experienceBucket", next.experienceBucket);
    if (next.status) sp.set("status", next.status);
    if (next.page > 1) sp.set("page", String(next.page));
    return sp.toString();
  }

  function applyFilters(next: DirectoryInitialFilters) {
    setFilters(next);
    const qs = buildQueryString(next);
    router.push(qs ? `/admin/directory?${qs}` : "/admin/directory");
  }

  function resetAll() {
    const empty: DirectoryInitialFilters = {
      q: "",
      profession: "",
      jobCategory: "",
      educationType: "",
      course: "",
      specialisation: "",
      institution: "",
      skill: "",
      skillCategory: "",
      language: "",
      location: "",
      outsideKerala: false,
      bloodGroup: "",
      occupationType: "",
      experienceBucket: "",
      status: "ALL",
      page: 1,
    };
    applyFilters(empty);
  }

  async function moderateMember(
    memberId: string,
    decision: "APPROVE" | "REJECT"
  ) {
    let rejectionReason: string | undefined;
    if (decision === "REJECT") {
      const reason = prompt("Reason for revision / rejection:");
      if (reason === null) return;
      rejectionReason = reason;
    }

    setModeratingId(memberId);
    const res = await fetch(`/api/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moderationAction: decision,
        rejectionReason,
      }),
    });
    setModeratingId(null);
    if (res.ok) {
      router.refresh();
    }
  }

  const exportQs = buildQueryString({ ...filters, page: 1 });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Human Resource Directory
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {initialData.total} matching member
            {initialData.total === 1 ? "" : "s"} found
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/reports/export?format=xlsx&${exportQs}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel
          </a>
          <Link href="/admin/members/new">
            <Button size="sm">
              <UserPlus className="h-4 w-4" />
              Add Member
            </Button>
          </Link>
        </div>
      </div>

      {/* Search-First Bar & View Toggle */}
      <Card>
        <CardContent className="pt-4 pb-4 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ ...filters, page: 1 });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <Input
                className="pl-9"
                placeholder="Search by name, profession, course, skill, language, location, blood group..."
                value={filters.q}
                onChange={(e) =>
                  setFilters({ ...filters, q: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit">Search</Button>
              <Button
                type="button"
                variant={showFilters ? "secondary" : "outline"}
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4" />
                Filters
              </Button>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`p-2 cursor-pointer ${
                    viewMode === "cards"
                      ? "bg-[#064E3B] text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                  title="Card View"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`p-2 cursor-pointer ${
                    viewMode === "table"
                      ? "bg-[#064E3B] text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          {/* Quick HR Discovery Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-slate-500 mr-1">Quick find:</span>
            {[
              { label: "Doctors", patch: { profession: "Doctor" } },
              { label: "Teachers", patch: { profession: "Teacher" } },
              {
                label: "Software Developers",
                patch: { profession: "Software Developer" },
              },
              { label: "Graphic Design", patch: { skill: "Graphic Design" } },
              { label: "Accounting", patch: { skill: "Accounting" } },
              {
                label: "Studying Medicine",
                patch: { course: "MBBS", occupationType: "STUDYING" },
              },
              { label: "Outside Kerala", patch: { outsideKerala: true } },
              { label: "Arabic Speakers", patch: { language: "Arabic" } },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  applyFilters({
                    q: "",
                    profession: "",
                    jobCategory: "",
                    educationType: "",
                    course: "",
                    specialisation: "",
                    institution: "",
                    skill: "",
                    skillCategory: "",
                    language: "",
                    location: "",
                    outsideKerala: false,
                    bloodGroup: "",
                    occupationType: "",
                    experienceBucket: "",
                    status: filters.status || "ALL",
                    page: 1,
                    ...preset.patch,
                  })
                }
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-[#064E3B] hover:text-[#064E3B] cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Combined Advanced Filters */}
          {showFilters && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Profession
                  </label>
                  <Select
                    value={filters.profession}
                    onChange={(e) =>
                      setFilters({ ...filters, profession: e.target.value })
                    }
                  >
                    <option value="">Any Profession</option>
                    {masterData.professions.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Job Category
                  </label>
                  <Select
                    value={filters.jobCategory}
                    onChange={(e) =>
                      setFilters({ ...filters, jobCategory: e.target.value })
                    }
                  >
                    <option value="">Any Job Category</option>
                    {masterData.jobCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Education Type
                  </label>
                  <Select
                    value={filters.educationType}
                    onChange={(e) =>
                      setFilters({ ...filters, educationType: e.target.value })
                    }
                  >
                    <option value="">Any Education Type</option>
                    {masterData.educationTypes.map((et) => (
                      <option key={et.id} value={et.name}>
                        {et.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Course / Qualification
                  </label>
                  <Input
                    placeholder="e.g. MBBS, B.Tech, B.Com"
                    value={filters.course}
                    onChange={(e) =>
                      setFilters({ ...filters, course: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Specialisation
                  </label>
                  <Input
                    placeholder="e.g. Pediatrics, Computer Science"
                    value={filters.specialisation}
                    onChange={(e) =>
                      setFilters({ ...filters, specialisation: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Skill
                  </label>
                  <Select
                    value={filters.skill}
                    onChange={(e) =>
                      setFilters({ ...filters, skill: e.target.value })
                    }
                  >
                    <option value="">Any Skill</option>
                    {masterData.skills.map((sk) => (
                      <option key={sk.id} value={sk.name}>
                        {sk.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Language
                  </label>
                  <Select
                    value={filters.language}
                    onChange={(e) =>
                      setFilters({ ...filters, language: e.target.value })
                    }
                  >
                    <option value="">Any Language</option>
                    {masterData.languages.map((lang) => (
                      <option key={lang.id} value={lang.name}>
                        {lang.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Job Location
                  </label>
                  <Input
                    placeholder="e.g. Dubai, Bengaluru, Kochi"
                    value={filters.location}
                    onChange={(e) =>
                      setFilters({ ...filters, location: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Occupation Status
                  </label>
                  <Select
                    value={filters.occupationType}
                    onChange={(e) =>
                      setFilters({ ...filters, occupationType: e.target.value })
                    }
                  >
                    <option value="">Any Status</option>
                    <option value="WORKING">Working</option>
                    <option value="STUDYING">Studying</option>
                    <option value="BOTH">Both</option>
                    <option value="NEITHER">Unemployed / Other</option>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Blood Group
                  </label>
                  <Select
                    value={filters.bloodGroup}
                    onChange={(e) =>
                      setFilters({ ...filters, bloodGroup: e.target.value })
                    }
                  >
                    <option value="">Any Blood Group</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Approval Status
                  </label>
                  <Select
                    value={filters.status}
                    onChange={(e) =>
                      setFilters({ ...filters, status: e.target.value })
                    }
                  >
                    <option value="ALL">All (Excl. Filter Reset)</option>
                    <option value="APPROVED">Approved Only</option>
                    <option value="PENDING">Pending Review</option>
                    <option value="DRAFT">Drafts</option>
                    <option value="REJECTED">Needs Revision</option>
                  </Select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#064E3B]"
                      checked={filters.outsideKerala}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          outsideKerala: e.target.checked,
                        })
                      }
                    />
                    Working Outside Kerala
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={resetAll}>
                  <X className="h-3.5 w-3.5" />
                  Clear All
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => applyFilters({ ...filters, page: 1 })}
                >
                  Apply Combined Filters
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {initialData.items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              No members match the selected search or filters.
            </p>
            <Button variant="outline" size="sm" onClick={resetAll}>
              Reset Search &amp; Filters
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialData.items.map((m) => {
            const waDigits = sanitizePhoneForWhatsApp(
              m.whatsappNumber || m.mobileNumber
            );
            const phoneNum = m.mobileNumber || m.whatsappNumber;
            const roleOrEdu =
              m.primaryProfession ||
              (m.educations[0]
                ? `${m.educations[0].courseName}${
                    m.educations[0].specialisation
                      ? ` (${m.educations[0].specialisation})`
                      : ""
                  }`
                : m.occupationType);

            return (
              <Card key={m.id} className="flex flex-col justify-between">
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/members/${m.id}`}
                        className="text-base font-semibold text-slate-900 hover:text-[#064E3B] truncate block"
                      >
                        {m.fullName}
                      </Link>
                      <p className="text-xs text-slate-500 truncate">
                        {m.family.familyCode} · {m.family.familyName}
                      </p>
                    </div>
                    <MemberStatusBadge status={m.status} />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {roleOrEdu}
                    </p>
                    {m.primaryOrganization && (
                      <p className="text-xs text-slate-500">
                        {m.primaryOrganization}
                      </p>
                    )}
                  </div>

                  {m.primaryJobLocation && (
                    <p className="flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      {m.primaryJobLocation}
                    </p>
                  )}

                  {m.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.skills.slice(0, 3).map((s) => (
                        <Badge key={s.id} variant="secondary">
                          {s.skill.name}
                        </Badge>
                      ))}
                      {m.skills.length > 3 && (
                        <Badge variant="outline">
                          +{m.skills.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {contactSettings.allowWhatsappContact && waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-[#064E3B] hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      )}
                      {contactSettings.allowPhoneContact && phoneNum && (
                        <a
                          href={`tel:${phoneNum}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          Call
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {m.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={moderatingId === m.id}
                            onClick={() => moderateMember(m.id, "APPROVE")}
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                            title="Approve"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={moderatingId === m.id}
                            onClick={() => moderateMember(m.id, "REJECT")}
                            className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            title="Reject / Request Revision"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <Link
                        href={`/admin/members/${m.id}`}
                        className="text-xs font-medium text-[#064E3B] hover:underline ml-1"
                      >
                        Profile →
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Profession / Education</th>
                  <th className="px-4 py-3 font-medium">Main Skills</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialData.items.map((m) => {
                  const waDigits = sanitizePhoneForWhatsApp(
                    m.whatsappNumber || m.mobileNumber
                  );
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="font-medium text-slate-900 hover:text-[#064E3B]"
                        >
                          {m.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {m.family.familyName} ({m.family.familyCode})
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {m.primaryProfession ||
                          m.educations[0]?.courseName ||
                          m.occupationType}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {m.skills.slice(0, 2).map((s) => (
                            <Badge key={s.id} variant="secondary">
                              {s.skill.name}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.primaryJobLocation || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {contactSettings.allowWhatsappContact && waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-medium text-[#064E3B] hover:underline"
                            >
                              WhatsApp
                            </a>
                          )}
                          {contactSettings.allowPhoneContact &&
                            (m.mobileNumber || m.whatsappNumber) && (
                              <a
                                href={`tel:${m.mobileNumber || m.whatsappNumber}`}
                                className="text-xs text-slate-600 hover:underline"
                              >
                                Call
                              </a>
                            )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <MemberStatusBadge status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {initialData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500">
            Page {initialData.page} of {initialData.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={initialData.page <= 1}
              onClick={() =>
                applyFilters({ ...filters, page: initialData.page - 1 })
              }
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={initialData.page >= initialData.totalPages}
              onClick={() =>
                applyFilters({ ...filters, page: initialData.page + 1 })
              }
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
