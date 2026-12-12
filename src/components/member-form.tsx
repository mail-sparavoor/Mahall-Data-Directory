"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Check,
  ChevronDown,
  Plus,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  BLOOD_GROUPS,
  EXPERTISE_LEVELS,
  LANGUAGE_PROFICIENCIES,
  memberUpsertSchema,
} from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { JobLocationField } from "@/components/job-location-field";
import { SelectWithOther } from "@/components/select-with-other";
import {
  INDIAN_EDUCATION_CATALOG,
  getEducationMetaForCourse,
  loadKeralaSchools,
} from "@/data/indian-education";

export interface MasterDataBundle {
  educationTypes: Array<{ id: string; name: string }>;
  courses: Array<{
    id: string;
    name: string;
    educationTypeId: string | null;
  }>;
  jobCategories: Array<{ id: string; name: string }>;
  professions: Array<{
    id: string;
    name: string;
    jobCategoryId: string | null;
    jobCategory?: { id: string; name: string } | null;
  }>;
  skillCategories: Array<{ id: string; name: string }>;
  skills: Array<{
    id: string;
    name: string;
    skillCategoryId: string;
    skillCategory: { id: string; name: string };
  }>;
  languages: Array<{ id: string; name: string }>;
}

export interface InitialMemberData {
  id: string;
  familyId: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: "MALE" | "FEMALE" | "OTHER";
  maritalStatus?: "SINGLE" | "MARRIED" | "WIDOWED" | "DIVORCED";
  spouseOfId?: string | null;
  whatsappNumber: string | null;
  mobileNumber: string | null;
  bloodGroup: string | null;
  occupationType: "WORKING" | "STUDYING" | "BOTH" | "NEITHER";
  status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  consentGiven: boolean;
  occupations: Array<{
    professionId: string | null;
    professionName: string;
    jobCategoryId: string | null;
    jobCategoryName: string | null;
    organization: string | null;
    jobLocation: string | null;
    experienceYears: number | null;
    isCurrent: boolean;
  }>;
  educations: Array<{
    educationTypeId: string | null;
    educationTypeName: string;
    courseId: string | null;
    courseName: string;
    specialisation: string | null;
    institutionName: string | null;
    qualificationStatus: "COMPLETED" | "PURSUING" | "DISCONTINUED";
    completionYear: number | null;
  }>;
  skills: Array<{
    skillId: string;
    expertiseLevel: string | null;
    yearsOfExperience: number | null;
  }>;
  languages: Array<{
    languageId: string;
    proficiency: string | null;
  }>;
}

type FormValues = z.input<typeof memberUpsertSchema>;

interface MemberFormProps {
  role: "ADMIN" | "FAMILY_HEAD";
  masterData: MasterDataBundle;
  families?: Array<{ id: string; familyCode: string; familyName: string }>;
  defaultFamilyId?: string;
  familyLabel?: string;
  initialMember?: InitialMemberData;
  redirectAfterSave: string;
  customSubmitEndpoint?: string;
  submissionToken?: string;
  hideDraftButton?: boolean;
  hideCancelButton?: boolean;
  multiStep?: boolean;
  newMemberBasePath?: string;
  spouseContext?: {
    spouseOfId: string;
    spouseOfName: string;
    defaultGender: "MALE" | "FEMALE";
    defaultFamilyId?: string;
  } | null;
  onAddSpouseNext?: (member: {
    id: string;
    fullName: string;
    gender: "MALE" | "FEMALE" | "OTHER";
    familyId: string;
  }) => void;
  onSuccess?: (data: { member?: { id: string; fullName: string } }) => void;
}

const COUNTRY_CODES = ["+91", "+971", "+966", "+974", "+965", "+968", "+973"];

function splitPhoneParts(raw: string | null | undefined): {
  code: string;
  local: string;
} {
  if (!raw) return { code: "+91", local: "" };
  const trimmed = raw.trim();
  for (const c of COUNTRY_CODES) {
    if (trimmed.startsWith(c)) {
      return { code: c, local: trimmed.slice(c.length).trim() };
    }
  }
  return { code: "+91", local: trimmed };
}

const fieldInputClass =
  "h-11 rounded-lg border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#064E3B] focus:ring-[#064E3B]/15";
const fieldLabelClass = "block text-sm font-medium text-slate-800 mb-1.5";

export function MemberForm({
  role,
  masterData,
  families = [],
  defaultFamilyId,
  familyLabel,
  initialMember,
  redirectAfterSave,
  customSubmitEndpoint,
  submissionToken,
  hideDraftButton = false,
  hideCancelButton = false,
  multiStep = false,
  newMemberBasePath,
  spouseContext = null,
  onAddSpouseNext,
  onSuccess,
}: MemberFormProps) {
  const router = useRouter();
  const [addSpouseNext, setAddSpouseNext] = useState(false);
  const initialWa = splitPhoneParts(initialMember?.whatsappNumber);
  const [waCode, setWaCode] = useState(initialWa.code);
  const [waLocal, setWaLocal] = useState(initialWa.local);
  const [sameAsWhatsapp, setSameAsWhatsapp] = useState(
    !initialMember ||
      !initialMember.mobileNumber ||
      initialMember.mobileNumber === initialMember.whatsappNumber
  );

  const [skillsOpen, setSkillsOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const skillsRef = useRef<HTMLDivElement>(null);
  const languagesRef = useRef<HTMLDivElement>(null);

  const [skillSearch, setSkillSearch] = useState("");
  const [languageSearch, setLanguageSearch] = useState("");
  const [skillCategoryFilter, setSkillCategoryFilter] = useState("ALL");
  const [customSkillName, setCustomSkillName] = useState("");
  const [customSkillCategory, setCustomSkillCategory] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState<"DRAFT" | "SUBMIT" | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [, setKeralaSchoolsReady] = useState(false);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (skillsRef.current && !skillsRef.current.contains(e.target as Node)) {
        setSkillsOpen(false);
      }
      if (
        languagesRef.current &&
        !languagesRef.current.contains(e.target as Node)
      ) {
        setLanguagesOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const form = useForm<FormValues>({
    resolver: zodResolver(memberUpsertSchema),
    defaultValues: {
      familyId:
        initialMember?.familyId ??
        spouseContext?.defaultFamilyId ??
        defaultFamilyId ??
        "",
      fullName: initialMember?.fullName ?? "",
      dateOfBirth: initialMember?.dateOfBirth
        ? initialMember.dateOfBirth.slice(0, 10)
        : "",
      gender: initialMember?.gender ?? spouseContext?.defaultGender ?? "MALE",
      maritalStatus:
        initialMember?.maritalStatus ?? (spouseContext ? "MARRIED" : "SINGLE"),
      spouseOfId: initialMember?.spouseOfId ?? spouseContext?.spouseOfId ?? null,
      whatsappNumber: initialMember?.whatsappNumber ?? "",
      mobileNumber: initialMember?.mobileNumber ?? "",
      bloodGroup: initialMember?.bloodGroup ?? "",
      occupationType:
        initialMember?.occupationType ??
        ("" as unknown as FormValues["occupationType"]),
      occupations:
        initialMember && initialMember.occupations.length > 0
          ? initialMember.occupations.map((o) => ({
              professionId: o.professionId,
              professionName: o.professionName,
              jobCategoryId: o.jobCategoryId,
              jobCategoryName: o.jobCategoryName ?? "",
              organization: o.organization ?? "",
              jobLocation: o.jobLocation ?? "",
              experienceYears: o.experienceYears ?? undefined,
              isCurrent: o.isCurrent,
            }))
          : [],
      educations:
        initialMember && initialMember.educations.length > 0
          ? initialMember.educations.map((e) => ({
              educationTypeId: e.educationTypeId,
              educationTypeName: e.educationTypeName,
              courseId: e.courseId,
              courseName: e.courseName,
              specialisation: e.specialisation ?? "",
              institutionName: e.institutionName ?? "",
              qualificationStatus: e.qualificationStatus,
              completionYear: e.completionYear ?? undefined,
            }))
          : [],
      skills:
        initialMember?.skills.map((s) => ({
          skillId: s.skillId,
          expertiseLevel: s.expertiseLevel ?? "Intermediate",
          yearsOfExperience: s.yearsOfExperience ?? undefined,
        })) ?? [],
      skillSuggestions: [],
      languages:
        initialMember?.languages.map((l) => ({
          languageId: l.languageId,
          proficiency: l.proficiency ?? "Fluent",
        })) ?? [],
      consentGiven: initialMember?.consentGiven ?? false,
      submissionAction: role === "ADMIN" ? "APPROVE" : "SUBMIT",
    },
  });

  const watchedEducations = form.watch("educations");
  const hasSchoolLevelEducation = (watchedEducations || []).some(
    (edu) =>
      edu?.educationTypeName === "SSLC or below" ||
      edu?.educationTypeName === "Higher Secondary"
  );

  useEffect(() => {
    if (!hasSchoolLevelEducation) return;
    let active = true;
    loadKeralaSchools().then(() => {
      if (active) setKeralaSchoolsReady(true);
    });
    return () => {
      active = false;
    };
  }, [hasSchoolLevelEducation]);

  const {
    fields: occupationFields,
    append: appendOccupation,
    remove: removeOccupation,
  } = useFieldArray({
    control: form.control,
    name: "occupations",
  });

  const {
    fields: educationFields,
    append: appendEducation,
    remove: removeEducation,
  } = useFieldArray({
    control: form.control,
    name: "educations",
  });

  function handleOccupationChange(nextValue: string) {
    form.setValue(
      "occupationType",
      nextValue as FormValues["occupationType"],
      { shouldValidate: true }
    );

    const currentOccs = form.getValues("occupations") ?? [];
    const currentEds = form.getValues("educations") ?? [];

    const hasNonEmptyOcc = currentOccs.some(
      (o) =>
        o.professionName.trim() ||
        (o.organization || "").trim() ||
        (o.jobLocation || "").trim()
    );
    const hasNonEmptyEd = currentEds.some(
      (e) =>
        e.courseName.trim() ||
        (e.specialisation || "").trim() ||
        (e.institutionName || "").trim()
    );

    if (nextValue === "WORKING" || nextValue === "BOTH") {
      if (currentOccs.length === 0) {
        appendOccupation({
          professionId: null,
          professionName: "",
          jobCategoryId: null,
          jobCategoryName: "",
          organization: "",
          jobLocation: "",
          experienceYears: undefined,
          isCurrent: true,
        });
      }
    } else if (!hasNonEmptyOcc && currentOccs.length > 0) {
      form.setValue("occupations", []);
    }

    if (nextValue === "STUDYING" || nextValue === "BOTH") {
      if (currentEds.length === 0) {
        appendEducation({
          educationTypeId: null,
          educationTypeName: "",
          courseId: null,
          courseName: "",
          specialisation: "",
          institutionName: "",
          qualificationStatus: "PURSUING",
          completionYear: undefined,
        });
      }
    } else if (!hasNonEmptyEd && currentEds.length > 0) {
      form.setValue("educations", []);
    }
  }

  // Sync combined WhatsApp + optional Phone same as WhatsApp
  function syncWhatsapp(nextCode: string, nextLocal: string, same: boolean) {
    const cleanLocal = nextLocal.trim();
    const combined = cleanLocal ? `${nextCode} ${cleanLocal}` : "";
    form.setValue("whatsappNumber", combined);
    if (same) {
      form.setValue("mobileNumber", combined);
    }
  }

  const selectedSkills = form.watch("skills") ?? [];
  const selectedLanguages = form.watch("languages") ?? [];
  const skillSuggestions = form.watch("skillSuggestions") ?? [];
  const occupationType = form.watch("occupationType");
  const genderValue = form.watch("gender");
  const maritalStatusValue = form.watch("maritalStatus");

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return masterData.skills.filter((sk) => {
      const matchesCat =
        skillCategoryFilter === "ALL" ||
        sk.skillCategoryId === skillCategoryFilter;
      const matchesQ =
        !q ||
        sk.name.toLowerCase().includes(q) ||
        sk.skillCategory.name.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [masterData.skills, skillSearch, skillCategoryFilter]);

  function toggleSkill(skillId: string) {
    const current = form.getValues("skills") ?? [];
    const exists = current.some((s) => s.skillId === skillId);
    if (exists) {
      form.setValue(
        "skills",
        current.filter((s) => s.skillId !== skillId),
        { shouldDirty: true }
      );
    } else {
      form.setValue(
        "skills",
        [...current, { skillId, expertiseLevel: "Intermediate" }],
        { shouldDirty: true }
      );
    }
  }

  function updateSkillLevel(skillId: string, level: string) {
    const current = form.getValues("skills") ?? [];
    form.setValue(
      "skills",
      current.map((s) =>
        s.skillId === skillId ? { ...s, expertiseLevel: level } : s
      ),
      { shouldDirty: true }
    );
  }

  function addCustomSuggestion() {
    const name = customSkillName.trim();
    if (name.length < 2) return;
    const current = form.getValues("skillSuggestions") ?? [];
    if (current.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    form.setValue(
      "skillSuggestions",
      [
        ...current,
        {
          name,
          suggestedCategory: customSkillCategory.trim() || undefined,
        },
      ],
      { shouldDirty: true }
    );
    setCustomSkillName("");
    setCustomSkillCategory("");
  }

  function toggleLanguage(languageId: string) {
    const current = form.getValues("languages") ?? [];
    const exists = current.some((l) => l.languageId === languageId);
    if (exists) {
      form.setValue(
        "languages",
        current.filter((l) => l.languageId !== languageId),
        { shouldDirty: true }
      );
    } else {
      form.setValue(
        "languages",
        [...current, { languageId, proficiency: "Fluent" }],
        { shouldDirty: true }
      );
    }
  }

  function updateLanguageProficiency(languageId: string, proficiency: string) {
    const current = form.getValues("languages") ?? [];
    form.setValue(
      "languages",
      current.map((l) =>
        l.languageId === languageId ? { ...l, proficiency } : l
      ),
      { shouldDirty: true }
    );
  }

  async function submitWithAction(action: "DRAFT" | "SUBMIT" | "APPROVE") {
    setServerError(null);
    form.setValue("submissionAction", action);
    setSavingMode(action === "DRAFT" ? "DRAFT" : "SUBMIT");

    const valid = await form.trigger();
    if (!valid) {
      setSavingMode(null);
      return;
    }

    try {
      const values = form.getValues();
      const url = customSubmitEndpoint
        ? customSubmitEndpoint
        : initialMember
          ? `/api/members/${initialMember.id}`
          : "/api/members";
      const method = customSubmitEndpoint
        ? "POST"
        : initialMember
          ? "PATCH"
          : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          submissionAction: action,
          ...(submissionToken ? { submissionToken } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Unable to save member profile.");
        setSavingMode(null);
        return;
      }

      if (
        addSpouseNext &&
        action !== "DRAFT" &&
        !spouseContext &&
        data.member
      ) {
        setSavingMode(null);
        if (onAddSpouseNext) {
          form.reset();
          onAddSpouseNext(data.member);
          return;
        }
        if (newMemberBasePath) {
          const targetGender =
            data.member.gender === "FEMALE" ? "MALE" : "FEMALE";
          const qs = new URLSearchParams({
            spouseOfId: data.member.id,
            spouseOfName: data.member.fullName,
            gender: targetGender,
            ...(data.member.familyId
              ? { familyId: data.member.familyId }
              : {}),
          });
          router.push(`${newMemberBasePath}?${qs.toString()}`);
          router.refresh();
          return;
        }
      }

      if (onSuccess) {
        setSavingMode(null);
        form.reset();
        onSuccess(data);
        return;
      }

      router.push(redirectAfterSave);
      router.refresh();
    } catch {
      setServerError("Network error while saving profile.");
      setSavingMode(null);
    }
  }

  const errors = form.formState.errors;

  return (
    <form
      onInput={(e) => {
        const target = e.target;
        if (
          (target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement) &&
          target.type !== "date" &&
          target.type !== "number"
        ) {
          const cleaned = target.value.replace(/[^\x20-\x7E\r\n\t]/g, "");
          if (cleaned !== target.value) {
            target.value = cleaned;
          }
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        submitWithAction(role === "ADMIN" ? "APPROVE" : "SUBMIT");
      }}
      className="member-form app-card rounded-[24px] border border-slate-200 bg-white p-5 sm:p-8 space-y-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="member-form-intro">
        <div className="member-form-intro-icon"><Sparkles className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <p className="member-form-kicker">COMMUNITY PROFILE</p>
          <h2>{initialMember ? "Refresh this member’s profile" : "Add a family member"}</h2>
          <p>Share the details that help your community recognize and support this member’s talents.</p>
        </div>
        <span className="member-form-private">Private &amp; secure</span>
      </div>
      {initialMember?.status === "REJECTED" && initialMember.rejectionReason && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">Admin Revision Note:</p>
          <p className="mt-0.5">{initialMember.rejectionReason}</p>
        </div>
      )}

      {spouseContext && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-[#064E3B]">
          <p className="font-semibold">
            {spouseContext.defaultGender === "FEMALE"
              ? `Adding Wife\u2019s Details for ${spouseContext.spouseOfName}`
              : `Adding Husband\u2019s Details for ${spouseContext.spouseOfName}`}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            Fill in her/his personal, education/job, and skill details below and
            submit.
          </p>
        </div>
      )}

      {multiStep && (
        <div className="member-stepper rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { num: 1, label: "Personal Details" },
              { num: 2, label: "Education / Job" },
              { num: 3, label: "Languages & Skills" },
            ].map((item) => {
              const isActive = step === item.num;
              const isDone = step > item.num;
              return (
                <div
                  key={item.num}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[#064E3B] text-white shadow-xs"
                      : isDone
                        ? "bg-emerald-100 text-[#064E3B]"
                        : "bg-white text-slate-500 border border-slate-200"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      isActive
                        ? "bg-white text-[#064E3B]"
                        : isDone
                          ? "bg-[#064E3B] text-white"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isDone ? "✓" : item.num}
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. Personal Details */}
      <section className={`member-form-section ${multiStep && step !== 1 ? "hidden" : "space-y-4"}`}>
        {role === "ADMIN" ? (
          <div>
            <label htmlFor="familyId" className={fieldLabelClass}>
              Family *
            </label>
            <Select
              id="familyId"
              className={fieldInputClass}
              {...form.register("familyId")}
            >
              <option value="">Select a family</option>
              {families.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.familyCode} — {f.familyName}
                </option>
              ))}
            </Select>
            {errors.familyId && (
              <p className="mt-1 text-xs text-red-600">
                {errors.familyId.message}
              </p>
            )}
          </div>
        ) : familyLabel ? (
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm">
            <span className="text-slate-500">Family</span>
            <span className="font-medium text-slate-900">{familyLabel}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fullName" className={fieldLabelClass}>
              Full Name
            </label>
            <Input
              id="fullName"
              className={fieldInputClass}
              placeholder="Enter member name"
              {...form.register("fullName")}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="dateOfBirth" className={fieldLabelClass}>
              Date of Birth
            </label>
            <Input
              id="dateOfBirth"
              type="date"
              className={fieldInputClass}
              {...form.register("dateOfBirth")}
            />
          </div>
        </div>

        {/* WhatsApp Number with Country Code + Checkbox */}
        <div className="space-y-2.5">
          <label htmlFor="whatsappLocal" className={fieldLabelClass}>
            WhatsApp number
          </label>
          <div className="flex h-11 w-full rounded-lg border border-slate-200 bg-white overflow-hidden focus-within:border-[#064E3B] focus-within:ring-2 focus-within:ring-[#064E3B]/15">
            <select
              aria-label="Country code"
              value={waCode}
              onChange={(e) => {
                setWaCode(e.target.value);
                syncWhatsapp(e.target.value, waLocal, sameAsWhatsapp);
              }}
              className="h-full bg-white pl-3 pr-2 text-sm text-slate-700 border-r border-slate-200 focus:outline-none cursor-pointer"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              id="whatsappLocal"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={waLocal}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                setWaLocal(digits);
                syncWhatsapp(waCode, digits, sameAsWhatsapp);
              }}
              placeholder="10-digit WhatsApp number"
              className="flex-1 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          {errors.whatsappNumber && (
            <p className="text-xs text-red-600">
              {errors.whatsappNumber.message}
            </p>
          )}

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none">
            <button
              type="button"
              role="checkbox"
              aria-checked={sameAsWhatsapp}
              onClick={() => {
                const next = !sameAsWhatsapp;
                setSameAsWhatsapp(next);
                syncWhatsapp(waCode, waLocal, next);
              }}
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                sameAsWhatsapp
                  ? "border-[#064E3B] bg-[#064E3B] text-white"
                  : "border-slate-300 bg-white"
              }`}
            >
              {sameAsWhatsapp && <Check className="h-3 w-3 stroke-[3]" />}
            </button>
            Phone number same as WhatsApp number
          </label>

          {!sameAsWhatsapp && (
            <div className="pt-1">
              <label htmlFor="mobileNumber" className={fieldLabelClass}>
                Mobile Number
              </label>
              <Input
                id="mobileNumber"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className={fieldInputClass}
                placeholder="10-digit mobile number"
                value={form.watch("mobileNumber") || ""}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                  form.setValue("mobileNumber", digits, {
                    shouldValidate: true,
                  });
                }}
              />
              {errors.mobileNumber && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.mobileNumber.message}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="gender" className={fieldLabelClass}>
              Gender
            </label>
            <Select
              id="gender"
              className={fieldInputClass}
              {...form.register("gender")}
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </Select>
          </div>

          <div>
            <label htmlFor="maritalStatus" className={fieldLabelClass}>
              Marital Status
            </label>
            <Select
              id="maritalStatus"
              className={fieldInputClass}
              value={maritalStatusValue || "SINGLE"}
              onChange={(e) => {
                const next = e.target.value as
                  | "SINGLE"
                  | "MARRIED"
                  | "WIDOWED"
                  | "DIVORCED";
                form.setValue("maritalStatus", next);
                if (next !== "MARRIED") {
                  setAddSpouseNext(false);
                }
              }}
            >
              <option value="SINGLE">Single</option>
              <option value="MARRIED">Married</option>
              <option value="WIDOWED">Widowed</option>
              <option value="DIVORCED">Divorced</option>
            </Select>
          </div>

          <div>
            <label htmlFor="bloodGroup" className={fieldLabelClass}>
              Blood Group
            </label>
            <Select
              id="bloodGroup"
              className={fieldInputClass}
              {...form.register("bloodGroup")}
            >
              <option value="">Select blood group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {maritalStatusValue === "MARRIED" &&
          !initialMember &&
          !spouseContext && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
              <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer select-none">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={addSpouseNext}
                  onClick={() => setAddSpouseNext(!addSpouseNext)}
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                    addSpouseNext
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {addSpouseNext && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span>
                  <span className="font-medium text-[#064E3B]">
                    {genderValue === "FEMALE"
                      ? "Also fill husband's details next"
                      : "Also fill wife's details next"}
                  </span>
                  <span className="block text-xs text-slate-600 mt-0.5">
                    After submitting this member, you will go directly to{" "}
                    {genderValue === "FEMALE" ? "the husband's" : "the wife's"}{" "}
                    data form.
                  </span>
                </span>
              </label>
            </div>
          )}
      </section>

      {/* 2. Education / Job Details */}
      <section className={`member-form-section ${multiStep && step !== 2 ? "hidden" : "space-y-4"}`}>
        <h2 className="member-section-title text-base font-semibold text-slate-900">
          Education/Job Details
        </h2>

        <div>
          <label htmlFor="occupationType" className={fieldLabelClass}>
            Occupation
          </label>
          <Select
            id="occupationType"
            className={`${fieldInputClass} ${
              !occupationType ? "text-slate-400" : "text-slate-900"
            }`}
            value={occupationType || ""}
            onChange={(e) => handleOccupationChange(e.target.value)}
          >
            <option value="">Select occupation</option>
            <option value="WORKING">Working</option>
            <option value="STUDYING">Studying</option>
            <option value="BOTH">Both (Working &amp; Studying)</option>
            <option value="NEITHER">Neither / Unemployed / Homemaker</option>
          </Select>
          {errors.occupationType && (
            <p className="mt-1 text-xs text-red-600">
              {errors.occupationType.message}
            </p>
          )}
        </div>

        {errors.occupations?.message && (
          <p className="text-xs text-red-600">{errors.occupations.message}</p>
        )}

        {/* Job Details shown directly when Working / Both (or if already populated) */}
        {occupationFields.length > 0 && (
          <div className="space-y-3 pt-1">
            {occupationFields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800">
                    {occupationFields.length > 1
                      ? `Job Details #${index + 1}`
                      : "Job Details"}
                  </span>
                  {occupationFields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOccupation(index)}
                      className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={fieldLabelClass}>
                      Select Profession
                    </label>
                    <Select
                      className={fieldInputClass}
                      value={
                        form.watch(`occupations.${index}.professionId`) || ""
                      }
                      onChange={(e) => {
                        const prof = masterData.professions.find(
                          (p) => p.id === e.target.value
                        );
                        if (prof) {
                          form.setValue(
                            `occupations.${index}.professionId`,
                            prof.id
                          );
                          form.setValue(
                            `occupations.${index}.professionName`,
                            prof.name
                          );
                          if (prof.jobCategory) {
                            form.setValue(
                              `occupations.${index}.jobCategoryId`,
                              prof.jobCategory.id
                            );
                            form.setValue(
                              `occupations.${index}.jobCategoryName`,
                              prof.jobCategory.name
                            );
                          }
                        } else {
                          form.setValue(
                            `occupations.${index}.professionId`,
                            null
                          );
                        }
                      }}
                    >
                      <option value="">Choose or enter custom below</option>
                      {masterData.professions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Job Name / Profession *
                    </label>
                    <Input
                      className={fieldInputClass}
                      placeholder="e.g. Doctor, Software Developer"
                      {...form.register(`occupations.${index}.professionName`)}
                    />
                  </div>

                  <div>
                    <label className={fieldLabelClass}>Job Category</label>
                    <Select
                      className={fieldInputClass}
                      value={
                        form.watch(`occupations.${index}.jobCategoryName`) || ""
                      }
                      onChange={(e) => {
                        const cat = masterData.jobCategories.find(
                          (c) => c.name === e.target.value
                        );
                        form.setValue(
                          `occupations.${index}.jobCategoryId`,
                          cat?.id || null
                        );
                        form.setValue(
                          `occupations.${index}.jobCategoryName`,
                          e.target.value
                        );
                      }}
                    >
                      <option value="">Select category</option>
                      {masterData.jobCategories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Organization / Company (Optional)
                    </label>
                    <Input
                      className={fieldInputClass}
                      placeholder="Enter organization name"
                      {...form.register(`occupations.${index}.organization`)}
                    />
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Experience (Years, Optional)
                    </label>
                    <Controller
                      control={form.control}
                      name={`occupations.${index}.experienceYears`}
                      render={({ field: expField }) => (
                        <Input
                          type="number"
                          min={0}
                          max={70}
                          step="0.5"
                          className={fieldInputClass}
                          placeholder="e.g. 5"
                          value={
                            expField.value === undefined ||
                            expField.value === null
                              ? ""
                              : String(expField.value)
                          }
                          onChange={(e) =>
                            expField.onChange(
                              e.target.value === ""
                                ? null
                                : Number(e.target.value)
                            )
                          }
                        />
                      )}
                    />
                  </div>

                  <Controller
                    control={form.control}
                    name={`occupations.${index}.jobLocation`}
                    render={({ field: locField }) => (
                      <JobLocationField
                        value={locField.value}
                        onChange={(nextLoc) => locField.onChange(nextLoc)}
                      />
                    )}
                  />
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  appendOccupation({
                    professionId: null,
                    professionName: "",
                    jobCategoryId: null,
                    jobCategoryName: "",
                    organization: "",
                    jobLocation: "",
                    experienceYears: undefined,
                    isCurrent: false,
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add another job
              </button>
              {educationFields.length === 0 && (
                <button
                  type="button"
                  onClick={() =>
                    appendEducation({
                      educationTypeId: null,
                      educationTypeName: "",
                      courseId: null,
                      courseName: "",
                      specialisation: "",
                      institutionName: "",
                      qualificationStatus: "COMPLETED",
                      completionYear: undefined,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#064E3B] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add educational qualification
                </button>
              )}
            </div>
          </div>
        )}

        {/* Education Details shown directly when Studying / Both (or added) */}
        {educationFields.length > 0 && (
          <div className="space-y-3 pt-1">
            {educationFields.map((field, index) => {
              const selectedTypeName = form.watch(
                `educations.${index}.educationTypeName`
              );
              const selectedCourseName = form.watch(
                `educations.${index}.courseName`
              );
              const selectedTypeId = form.watch(
                `educations.${index}.educationTypeId`
              );
              const dbCourses = selectedTypeId
                ? masterData.courses.filter(
                    (c) => c.educationTypeId === selectedTypeId
                  )
                : masterData.courses;

              const catalogMatch = INDIAN_EDUCATION_CATALOG.find(
                (item) =>
                  item.type.toLowerCase() ===
                  (selectedTypeName || "").toLowerCase()
              );
              const mergedCourseOptions = Array.from(
                new Set([
                  ...(catalogMatch
                    ? catalogMatch.courses
                    : INDIAN_EDUCATION_CATALOG.flatMap((c) => c.courses)),
                  ...dbCourses.map((c) => c.name),
                ])
              );

              const allEducationTypes = Array.from(
                new Set([
                  ...INDIAN_EDUCATION_CATALOG.map((et) => et.type),
                  ...masterData.educationTypes.map((et) => et.name),
                ])
              );

              const isSchoolLevel =
                selectedTypeName === "SSLC or below" ||
                selectedTypeName === "Higher Secondary";

              const courseMeta = getEducationMetaForCourse(
                selectedCourseName || "",
                selectedTypeName || ""
              );

              return (
                <div
                  key={field.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-800">
                      {educationFields.length > 1
                        ? `Education Details #${index + 1}`
                        : "Education Details"}
                    </span>
                    {(educationFields.length > 1 ||
                      (occupationType !== "STUDYING" &&
                        occupationType !== "BOTH")) && (
                      <button
                        type="button"
                        onClick={() => removeEducation(index)}
                        className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={fieldLabelClass}>
                        Education Type *
                      </label>
                      <Select
                        className={fieldInputClass}
                        value={selectedTypeName || ""}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          const et = masterData.educationTypes.find(
                            (t) => t.name === nextType
                          );
                          form.setValue(
                            `educations.${index}.educationTypeId`,
                            et?.id || null
                          );
                          form.setValue(
                            `educations.${index}.educationTypeName`,
                            nextType
                          );
                          // Reset dependent fields when Education Type changes
                          form.setValue(`educations.${index}.courseId`, null);
                          form.setValue(`educations.${index}.courseName`, "");
                          form.setValue(
                            `educations.${index}.specialisation`,
                            ""
                          );
                          form.setValue(
                            `educations.${index}.institutionName`,
                            ""
                          );
                        }}
                      >
                        <option value="">Select education type</option>
                        {allEducationTypes.map((etName) => (
                          <option key={etName} value={etName}>
                            {etName}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <Controller
                      control={form.control}
                      name={`educations.${index}.courseName`}
                      render={({ field: courseField }) => (
                        <SelectWithOther
                          label="Course *"
                          placeholder="Select course"
                          customPlaceholder="Enter custom course name"
                          options={mergedCourseOptions}
                          value={courseField.value || ""}
                          onChange={(nextCourseName) => {
                            const matched = masterData.courses.find(
                              (c) => c.name === nextCourseName
                            );
                            form.setValue(
                              `educations.${index}.courseId`,
                              matched?.id || null
                            );
                            courseField.onChange(nextCourseName);

                            // Update dependent Specialisation & Institution based on selected Course
                            const nextMeta = getEducationMetaForCourse(
                              nextCourseName,
                              selectedTypeName || ""
                            );
                            const prevSpec =
                              form.getValues(
                                `educations.${index}.specialisation`
                              ) || "";
                            if (
                              !nextMeta.needsSpecialisation ||
                              (prevSpec &&
                                !nextMeta.specialisations.includes(prevSpec))
                            ) {
                              form.setValue(
                                `educations.${index}.specialisation`,
                                ""
                              );
                            }

                            const prevInst =
                              form.getValues(
                                `educations.${index}.institutionName`
                              ) || "";
                            if (
                              prevInst &&
                              nextMeta.institutions.length > 0 &&
                              !nextMeta.institutions.includes(prevInst)
                            ) {
                              form.setValue(
                                `educations.${index}.institutionName`,
                                ""
                              );
                            }
                          }}
                        />
                      )}
                    />

                    {courseMeta.needsSpecialisation && (
                      <Controller
                        control={form.control}
                        name={`educations.${index}.specialisation`}
                        render={({ field: specField }) => (
                          <SelectWithOther
                            key={`spec-${index}-${selectedCourseName || selectedTypeName}`}
                            label="Specialisation"
                            placeholder="Select specialisation"
                            customPlaceholder="Enter custom specialisation"
                            options={courseMeta.specialisations}
                            value={specField.value || ""}
                            onChange={(val) => specField.onChange(val)}
                          />
                        )}
                      />
                    )}

                    <Controller
                      control={form.control}
                      name={`educations.${index}.institutionName`}
                      render={({ field: instField }) => (
                        <SelectWithOther
                          key={`inst-${index}-${selectedCourseName || selectedTypeName}`}
                          label="Institution Name"
                          placeholder={
                            isSchoolLevel
                              ? "Select school"
                              : "Select institution / university"
                          }
                          customPlaceholder={
                            isSchoolLevel
                              ? "Enter school name"
                              : "Enter institution name"
                          }
                          options={courseMeta.institutions}
                          value={instField.value || ""}
                          onChange={(val) => instField.onChange(val)}
                        />
                      )}
                    />

                    <div>
                      <label className={fieldLabelClass}>Status</label>
                      <Select
                        className={fieldInputClass}
                        {...form.register(
                          `educations.${index}.qualificationStatus`
                        )}
                      >
                        <option value="COMPLETED">Completed</option>
                        <option value="PURSUING">Pursuing</option>
                        <option value="DISCONTINUED">Discontinued</option>
                      </Select>
                    </div>

                    <div>
                      <label className={fieldLabelClass}>Year</label>
                      <Controller
                        control={form.control}
                        name={`educations.${index}.completionYear`}
                        render={({ field: yrField }) => (
                          <Input
                            type="number"
                            className={fieldInputClass}
                            placeholder="2023"
                            value={
                              yrField.value === undefined ||
                              yrField.value === null
                                ? ""
                                : String(yrField.value)
                            }
                            onChange={(e) =>
                              yrField.onChange(
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value)
                              )
                            }
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() =>
                appendEducation({
                  educationTypeId: null,
                  educationTypeName: "",
                  courseId: null,
                  courseName: "",
                  specialisation: "",
                  institutionName: "",
                  qualificationStatus: "COMPLETED",
                  completionYear: undefined,
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add another qualification
            </button>
          </div>
        )}
      </section>

      {/* 3. Languages & Skills (Dropdown multi-select style) */}
      <section className={`member-form-section ${multiStep && step !== 3 ? "hidden" : "space-y-4"}`}>
        <h2 className="member-section-title text-base font-semibold text-slate-900">
          Languages &amp; Skills
        </h2>

        {/* Skills Multi-Select */}
        <div ref={skillsRef} className="relative space-y-2">
          <label className={fieldLabelClass}>Skills</label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              setSkillsOpen(!skillsOpen);
              setLanguagesOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSkillsOpen(!skillsOpen);
                setLanguagesOpen(false);
              }
            }}
            className={`min-h-11 w-full rounded-lg border bg-white px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors ${
              skillsOpen
                ? "border-[#064E3B] ring-2 ring-[#064E3B]/15"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              {selectedSkills.length === 0 && skillSuggestions.length === 0 ? (
                <span className="text-sm text-slate-400 px-1">
                  Select skills...
                </span>
              ) : (
                <>
                  {selectedSkills.map((sel) => {
                    const sk = masterData.skills.find(
                      (x) => x.id === sel.skillId
                    );
                    if (!sk) return null;
                    return (
                      <span
                        key={sel.skillId}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                      >
                        <span className="max-w-[160px] truncate">{sk.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSkill(sel.skillId);
                          }}
                          className="text-slate-500 hover:text-slate-900 cursor-pointer"
                          aria-label={`Remove ${sk.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    );
                  })}
                  {skillSuggestions.map((s, idx) => (
                    <span
                      key={`sug-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900"
                    >
                      <span className="max-w-[160px] truncate">
                        {s.name} (Suggested)
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          form.setValue(
                            "skillSuggestions",
                            skillSuggestions.filter((_, i) => i !== idx)
                          );
                        }}
                        className="text-amber-700 hover:text-amber-950 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                skillsOpen ? "rotate-180" : ""
              }`}
            />
          </div>

          {skillsOpen && (
            <div className="z-20 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search select..."
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {skillSearch && (
                  <button
                    type="button"
                    onClick={() => setSkillSearch("")}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-60 overflow-y-auto py-1">
                {filteredSkills.length === 0 ? (
                  <p className="px-3.5 py-3 text-sm text-slate-500">
                    No matching skills found.
                  </p>
                ) : (
                  filteredSkills.map((sk) => {
                    const selected = selectedSkills.find(
                      (s) => s.skillId === sk.id
                    );
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => toggleSkill(sk.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#d6c7a9]/45 text-slate-900 font-medium"
                            : "text-slate-800 hover:bg-[#d6c7a9]/25"
                        }`}
                      >
                        <span>{sk.name}</span>
                        <span className="text-xs text-slate-500 flex items-center gap-2">
                          <span>{sk.skillCategory.name}</span>
                          {selected && (
                            <Check className="h-4 w-4 text-[#064E3B]" />
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Suggest new skill */}
              <div className="border-t border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                <p className="text-xs font-medium text-slate-600">
                  Suggest a Custom Skill
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    className="h-8 text-xs bg-white"
                    placeholder="Skill name"
                    value={customSkillName}
                    onChange={(e) => setCustomSkillName(e.target.value)}
                  />
                  <Input
                    className="h-8 text-xs bg-white"
                    placeholder="Category (optional)"
                    value={customSkillCategory}
                    onChange={(e) => setCustomSkillCategory(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={addCustomSuggestion}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Suggest
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Languages Known Multi-Select */}
        <div ref={languagesRef} className="relative space-y-2">
          <label className={fieldLabelClass}>Languages Known</label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              setLanguagesOpen(!languagesOpen);
              setSkillsOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLanguagesOpen(!languagesOpen);
                setSkillsOpen(false);
              }
            }}
            className={`min-h-11 w-full rounded-lg border bg-white px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors ${
              languagesOpen
                ? "border-[#064E3B] ring-2 ring-[#064E3B]/15"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              {selectedLanguages.length === 0 ? (
                <span className="text-sm text-slate-400 px-1">
                  Select languages...
                </span>
              ) : (
                selectedLanguages.map((sel) => {
                  const lang = masterData.languages.find(
                    (x) => x.id === sel.languageId
                  );
                  if (!lang) return null;
                  return (
                    <span
                      key={sel.languageId}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                    >
                      <span className="max-w-[160px] truncate">
                        {lang.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLanguage(sel.languageId);
                        }}
                        className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        aria-label={`Remove ${lang.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  );
                })
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                languagesOpen ? "rotate-180" : ""
              }`}
            />
          </div>

          {languagesOpen && (
            <div className="z-20 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search select..."
                  value={languageSearch}
                  onChange={(e) => setLanguageSearch(e.target.value)}
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {languageSearch && (
                  <button
                    type="button"
                    onClick={() => setLanguageSearch("")}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-60 overflow-y-auto py-1">
                {masterData.languages
                  .filter((lang) =>
                    lang.name
                      .toLowerCase()
                      .includes(languageSearch.trim().toLowerCase())
                  )
                  .map((lang) => {
                    const selected = selectedLanguages.find(
                      (l) => l.languageId === lang.id
                    );
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => toggleLanguage(lang.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#d6c7a9]/45 text-slate-900 font-medium"
                            : "text-slate-800 hover:bg-[#d6c7a9]/25"
                        }`}
                      >
                        <span>{lang.name}</span>
                        {selected && (
                          <Check className="h-4 w-4 text-[#064E3B]" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Consent & Actions */}
      <section
        className={
          multiStep && step !== 3
            ? "hidden"
            : "pt-4 border-t border-slate-100 space-y-4"
        }
      >
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#064E3B]"
            {...form.register("consentGiven")}
          />
          <span className="text-sm text-slate-600">
            I confirm that the member&apos;s consent has been obtained to store
            and use this information in the Mahall Human Resource Directory.
          </span>
        </label>
        {errors.consentGiven && (
          <p className="text-xs text-red-600">{errors.consentGiven.message}</p>
        )}

        {serverError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {multiStep && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(2)}
              disabled={savingMode !== null}
            >
              ← Back
            </Button>
          )}
          {!hideCancelButton && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.back()}
              disabled={savingMode !== null}
            >
              Cancel
            </Button>
          )}
          {!hideDraftButton && (
            <Button
              type="button"
              variant="outline"
              disabled={savingMode !== null}
              onClick={() => submitWithAction("DRAFT")}
            >
              <Save className="h-4 w-4" />
              {savingMode === "DRAFT" ? "Saving Draft..." : "Save Draft"}
            </Button>
          )}
          <Button type="submit" disabled={savingMode !== null}>
            <Send className="h-4 w-4" />
            {savingMode === "SUBMIT"
              ? "Saving..."
              : role === "ADMIN"
                ? "Save & Approve Member"
                : "Submit for Directory"}
          </Button>
        </div>
      </section>

      {multiStep && step === 1 && (
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button
            type="button"
            onClick={async () => {
              const ok = await form.trigger([
                "fullName",
                "dateOfBirth",
                "gender",
                "whatsappNumber",
                "mobileNumber",
              ]);
              if (ok) setStep(2);
            }}
          >
            Next: Education / Job →
          </Button>
        </div>
      )}

      {multiStep && step === 2 && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={() => setStep(1)}>
            ← Back
          </Button>
          <Button
            type="button"
            onClick={async () => {
              const ok = await form.trigger([
                "occupationType",
                "occupations",
                "educations",
              ]);
              if (ok) setStep(3);
            }}
          >
            Next: Languages &amp; Skills →
          </Button>
        </div>
      )}
    </form>
  );
}
