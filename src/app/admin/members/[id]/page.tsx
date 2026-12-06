import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  GraduationCap,
  Languages,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Sparkles,
} from "lucide-react";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { memberFullInclude } from "@/lib/member-service";
import {
  calculateAge,
  formatDate,
  sanitizePhoneForWhatsApp,
} from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MemberStatusBadge,
  OccupationTypeBadge,
} from "@/components/status-badge";
import { MemberModerationActions } from "@/components/member-moderation-actions";
import { DeleteMemberButton } from "@/components/delete-member-button";

export const dynamic = "force-dynamic";

export default async function AdminMemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const { id } = await params;
  const [member, logs] = await Promise.all([
    prisma.member.findUnique({
      where: { id },
      include: memberFullInclude,
    }),
    prisma.activityLog.findMany({
      where: { entityType: "MEMBER", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  if (!member) notFound();

  const age = calculateAge(member.dateOfBirth);
  const waDigits = sanitizePhoneForWhatsApp(
    member.whatsappNumber || member.mobileNumber
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/directory"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Directory
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {member.fullName}
            </h1>
            <MemberStatusBadge status={member.status} />
            <OccupationTypeBadge type={member.occupationType} />
          </div>
          <p className="text-sm text-slate-600">
            Family: {member.family.familyName} ({member.family.familyCode})
            {member.family.wardOrArea ? ` · ${member.family.wardOrArea}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MemberModerationActions
            memberId={member.id}
            currentStatus={member.status}
          />
          <Link href={`/admin/members/${member.id}/edit`}>
            <Button variant="outline" size="sm">
              <Pencil className="h-4 w-4" />
              Edit Profile
            </Button>
          </Link>
          <DeleteMemberButton
            memberId={member.id}
            memberName={member.fullName}
            redirectTo="/admin/directory"
          />
        </div>
      </div>

      {/* Contact & Personal Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Personal &amp; Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Gender</p>
              <p className="font-medium text-slate-900">{member.gender}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Marital Status</p>
              <p className="font-medium text-slate-900">
                {member.maritalStatus}
                {member.spouseOf ? (
                  <>
                    {" "}
                    (Spouse of{" "}
                    <Link
                      href={`/admin/members/${member.spouseOf.id}`}
                      className="text-[#064E3B] underline"
                    >
                      {member.spouseOf.fullName}
                    </Link>
                    )
                  </>
                ) : member.spouses.length > 0 ? (
                  <>
                    {" "}
                    (Spouse:{" "}
                    <Link
                      href={`/admin/members/${member.spouses[0].id}`}
                      className="text-[#064E3B] underline"
                    >
                      {member.spouses[0].fullName}
                    </Link>
                    )
                  </>
                ) : null}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Date of Birth</p>
              <p className="font-medium text-slate-900">
                {formatDate(member.dateOfBirth)}
                {age !== null ? ` (${age} yrs)` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Blood Group</p>
              <p className="font-medium text-slate-900">
                {member.bloodGroup || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">WhatsApp</p>
              <p className="font-medium text-slate-900">
                {member.whatsappNumber || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mobile</p>
              <p className="font-medium text-slate-900">
                {member.mobileNumber || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Consent Recorded</p>
              <p className="font-medium text-slate-900">
                {member.consentGiven
                  ? `Yes (${formatDate(member.consentAt)})`
                  : "No"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Direct Contact</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-2.5">
            {waDigits ? (
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-lg bg-[#064E3B] text-white px-4 py-2.5 text-sm font-medium hover:bg-[#053f30]"
              >
                <MessageCircle className="h-4 w-4" />
                Message on WhatsApp
              </a>
            ) : (
              <p className="text-xs text-slate-500">
                No WhatsApp number on file.
              </p>
            )}
            {(member.mobileNumber || member.whatsappNumber) && (
              <a
                href={`tel:${member.mobileNumber || member.whatsappNumber}`}
                className="flex items-center justify-center gap-2 w-full rounded-lg border border-slate-200 bg-white text-slate-800 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
              >
                <Phone className="h-4 w-4" />
                Call {member.mobileNumber || member.whatsappNumber}
              </a>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Professional Details */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#064E3B]" />
            Professional Details
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {member.occupations.length === 0 ? (
            <p className="text-sm text-slate-500">
              No occupation records added.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {member.occupations.map((occ) => (
                <div
                  key={occ.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {occ.professionName}
                      {occ.jobCategoryName ? ` · ${occ.jobCategoryName}` : ""}
                    </p>
                    <p className="text-sm text-slate-600">
                      {occ.organization || "Independent / Organization not specified"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    {occ.jobLocation && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {occ.jobLocation}
                      </span>
                    )}
                    {occ.experienceYears !== null && (
                      <Badge variant="outline">
                        {occ.experienceYears} yrs exp
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Education Details */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#064E3B]" />
            Educational Qualifications
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {member.educations.length === 0 ? (
            <p className="text-sm text-slate-500">
              No education records added.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {member.educations.map((ed) => (
                <div
                  key={ed.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ed.courseName}
                      {ed.specialisation ? ` — ${ed.specialisation}` : ""}
                    </p>
                    <p className="text-sm text-slate-600">
                      {ed.institutionName || ed.educationTypeName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{ed.educationTypeName}</Badge>
                    <Badge variant="outline">{ed.qualificationStatus}</Badge>
                    {ed.completionYear && (
                      <span className="text-xs text-slate-500">
                        {ed.completionYear}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Skills & Languages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#064E3B]" />
              Skills &amp; Expertise
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {member.skills.length === 0 ? (
              <p className="text-sm text-slate-500">No skills selected.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {member.skills.map((s) => (
                  <Badge key={s.id} variant="default" className="py-1 px-2.5">
                    {s.skill.name}
                    {s.expertiseLevel ? ` · ${s.expertiseLevel}` : ""}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-[#064E3B]" />
              Languages Known
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {member.languages.length === 0 ? (
              <p className="text-sm text-slate-500">No languages selected.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {member.languages.map((l) => (
                  <Badge key={l.id} variant="outline" className="py-1 px-2.5">
                    {l.language.name}
                    {l.proficiency ? ` · ${l.proficiency}` : ""}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Member Activity Log */}
      {logs.length > 0 && (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-sm">Recent Activity History</CardTitle>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100 text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="py-2 flex items-center justify-between text-slate-600"
              >
                <span>
                  <strong className="text-slate-800">{log.action}</strong> by{" "}
                  {log.actorLabel}
                </span>
                <span>{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
