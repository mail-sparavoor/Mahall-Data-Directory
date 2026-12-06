"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface MasterDataAll {
  jobCategories: Array<{ id: string; name: string; isActive: boolean }>;
  professions: Array<{
    id: string;
    name: string;
    isActive: boolean;
    jobCategory: { id: string; name: string } | null;
  }>;
  educationTypes: Array<{
    id: string;
    name: string;
    sortOrder: number;
    isActive: boolean;
  }>;
  courses: Array<{
    id: string;
    name: string;
    isActive: boolean;
    educationType: { id: string; name: string } | null;
  }>;
  skillCategories: Array<{ id: string; name: string; isActive: boolean }>;
  skills: Array<{
    id: string;
    name: string;
    isActive: boolean;
    skillCategory: { id: string; name: string };
  }>;
  languages: Array<{ id: string; name: string; isActive: boolean }>;
  skillSuggestions: Array<{
    id: string;
    name: string;
    suggestedCategory: string | null;
    status: string;
  }>;
}

type TabKey = "professions" | "education" | "skills" | "languages";

export function AdminMasterDataClient({ data }: { data: MasterDataAll }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("professions");
  const [error, setError] = useState<string | null>(null);

  // Add form states
  const [jobCatName, setJobCatName] = useState("");
  const [profName, setProfName] = useState("");
  const [profCatId, setProfCatId] = useState("");

  const [edTypeName, setEdTypeName] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseEdTypeId, setCourseEdTypeId] = useState("");

  const [skillCatName, setSkillCatName] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillCatId, setSkillCatId] = useState(
    data.skillCategories[0]?.id || ""
  );

  const [langName, setLangName] = useState("");

  async function addItem(
    type:
      | "jobCategory"
      | "profession"
      | "educationType"
      | "course"
      | "skillCategory"
      | "skill"
      | "language",
    name: string,
    parentId?: string
  ) {
    setError(null);
    const res = await fetch("/api/master-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        name: name.trim(),
        parentId: parentId || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to add item.");
      return false;
    }
    router.refresh();
    return true;
  }

  async function toggleActive(
    type:
      | "jobCategory"
      | "profession"
      | "educationType"
      | "course"
      | "skillCategory"
      | "skill"
      | "language",
    id: string,
    currentActive: boolean
  ) {
    await fetch("/api/master-data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, isActive: !currentActive }),
    });
    router.refresh();
  }

  async function reviewSuggestion(
    suggestionId: string,
    decision: "APPROVE" | "REJECT",
    skillCategoryId?: string
  ) {
    await fetch("/api/master-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REVIEW_SUGGESTION",
        suggestionId,
        decision,
        skillCategoryId,
      }),
    });
    router.refresh();
  }

  const pendingSuggestions = data.skillSuggestions.filter(
    (s) => s.status === "PENDING"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Master Data Management
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage professions, job categories, education types, courses, skills,
          custom skill suggestions, and languages.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "professions" as const, label: "Jobs & Professions" },
          { key: "education" as const, label: "Education & Courses" },
          {
            key: "skills" as const,
            label: `Skills & Suggestions${
              pendingSuggestions.length ? ` (${pendingSuggestions.length})` : ""
            }`,
          },
          { key: "languages" as const, label: "Languages" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setError(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium cursor-pointer ${
              tab === t.key
                ? "bg-[#064E3B] text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Jobs & Professions */}
      {tab === "professions" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Job Categories</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await addItem("jobCategory", jobCatName))
                    setJobCatName("");
                }}
                className="flex gap-2"
              >
                <Input
                  placeholder="New job category name"
                  value={jobCatName}
                  onChange={(e) => setJobCatName(e.target.value)}
                  required
                />
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </form>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {data.jobCategories.map((c) => (
                  <div
                    key={c.id}
                    className="py-2 flex items-center justify-between text-sm"
                  >
                    <span className={c.isActive ? "text-slate-900" : "text-slate-400 line-through"}>
                      {c.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        toggleActive("jobCategory", c.id, c.isActive)
                      }
                      className="cursor-pointer"
                    >
                      <Badge variant={c.isActive ? "success" : "secondary"}>
                        {c.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Professions</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await addItem("profession", profName, profCatId))
                    setProfName("");
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <Input
                  placeholder="Profession name"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  required
                />
                <Select
                  value={profCatId}
                  onChange={(e) => setProfCatId(e.target.value)}
                >
                  <option value="">Category (optional)</option>
                  {data.jobCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Add Profession
                </Button>
              </form>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {data.professions.map((p) => (
                  <div
                    key={p.id}
                    className="py-2 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className={p.isActive ? "text-slate-900" : "text-slate-400 line-through"}>
                        {p.name}
                      </p>
                      {p.jobCategory && (
                        <p className="text-xs text-slate-500">
                          {p.jobCategory.name}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        toggleActive("profession", p.id, p.isActive)
                      }
                      className="cursor-pointer"
                    >
                      <Badge variant={p.isActive ? "success" : "secondary"}>
                        {p.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Education & Courses */}
      {tab === "education" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Education Types</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await addItem("educationType", edTypeName))
                    setEdTypeName("");
                }}
                className="flex gap-2"
              >
                <Input
                  placeholder="New education type"
                  value={edTypeName}
                  onChange={(e) => setEdTypeName(e.target.value)}
                  required
                />
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </form>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {data.educationTypes.map((et) => (
                  <div
                    key={et.id}
                    className="py-2 flex items-center justify-between text-sm"
                  >
                    <span className={et.isActive ? "text-slate-900" : "text-slate-400 line-through"}>
                      {et.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        toggleActive("educationType", et.id, et.isActive)
                      }
                      className="cursor-pointer"
                    >
                      <Badge variant={et.isActive ? "success" : "secondary"}>
                        {et.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Courses</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await addItem("course", courseName, courseEdTypeId))
                    setCourseName("");
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <Input
                  placeholder="Course name (e.g. BDS)"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  required
                />
                <Select
                  value={courseEdTypeId}
                  onChange={(e) => setCourseEdTypeId(e.target.value)}
                >
                  <option value="">Education Type</option>
                  {data.educationTypes.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Add Course
                </Button>
              </form>
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {data.courses.map((c) => (
                  <div
                    key={c.id}
                    className="py-2 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className={c.isActive ? "text-slate-900" : "text-slate-400 line-through"}>
                        {c.name}
                      </p>
                      {c.educationType && (
                        <p className="text-xs text-slate-500">
                          {c.educationType.name}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleActive("course", c.id, c.isActive)}
                      className="cursor-pointer"
                    >
                      <Badge variant={c.isActive ? "success" : "secondary"}>
                        {c.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Skills & Suggestions */}
      {tab === "skills" && (
        <div className="space-y-6">
          {pendingSuggestions.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/40">
              <CardHeader className="border-b border-amber-100">
                <CardTitle className="text-base text-amber-900">
                  Custom Skill Suggestions from Families ({pendingSuggestions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 divide-y divide-amber-100">
                {pendingSuggestions.map((s) => (
                  <div
                    key={s.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500">
                        Suggested category:{" "}
                        {s.suggestedCategory || "General"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          reviewSuggestion(
                            s.id,
                            "APPROVE",
                            data.skillCategories[0]?.id
                          )
                        }
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve &amp; Add to Skills
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => reviewSuggestion(s.id, "REJECT")}
                      >
                        <X className="h-3.5 w-3.5" />
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Skill Categories</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await addItem("skillCategory", skillCatName))
                      setSkillCatName("");
                  }}
                  className="flex gap-2"
                >
                  <Input
                    placeholder="New skill category"
                    value={skillCatName}
                    onChange={(e) => setSkillCatName(e.target.value)}
                    required
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </form>
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {data.skillCategories.map((sc) => (
                    <div
                      key={sc.id}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <span>{sc.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          toggleActive("skillCategory", sc.id, sc.isActive)
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={sc.isActive ? "success" : "secondary"}>
                          {sc.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Skills Database</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await addItem("skill", skillName, skillCatId))
                      setSkillName("");
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  <Input
                    placeholder="Skill name"
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    required
                  />
                  <Select
                    value={skillCatId}
                    onChange={(e) => setSkillCatId(e.target.value)}
                    required
                  >
                    {data.skillCategories.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </Select>
                  <Button type="submit" size="sm">
                    <Plus className="h-4 w-4" />
                    Add Skill
                  </Button>
                </form>
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {data.skills.map((sk) => (
                    <div
                      key={sk.id}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <div>
                        <p>{sk.name}</p>
                        <p className="text-xs text-slate-500">
                          {sk.skillCategory.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toggleActive("skill", sk.id, sk.isActive)
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={sk.isActive ? "success" : "secondary"}>
                          {sk.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Languages */}
      {tab === "languages" && (
        <Card className="max-w-xl">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Languages</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (await addItem("language", langName)) setLangName("");
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="New language (e.g. French)"
                value={langName}
                onChange={(e) => setLangName(e.target.value)}
                required
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add Language
              </Button>
            </form>
            <div className="divide-y divide-slate-100">
              {data.languages.map((l) => (
                <div
                  key={l.id}
                  className="py-2 flex items-center justify-between text-sm"
                >
                  <span>{l.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleActive("language", l.id, l.isActive)}
                    className="cursor-pointer"
                  >
                    <Badge variant={l.isActive ? "success" : "secondary"}>
                      {l.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
