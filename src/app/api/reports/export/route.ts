import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getVerifiedSession } from "@/lib/auth";
import { buildDirectoryWhereClause } from "@/lib/directory-query";
import { memberFullInclude } from "@/lib/member-service";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { formatDate } from "@/lib/utils";
import { MemberStatus, OccupationType } from "@prisma/client";

export async function GET(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const reportType = sp.get("type") === "families" ? "families" : "members";

  if (reportType === "families") {
    const families = await prisma.family.findMany({
      include: {
        members: {
          select: { id: true, status: true },
        },
      },
      orderBy: { familyCode: "asc" },
    });

    const rows = families.map((f) => {
      const total = f.members.length;
      const approved = f.members.filter((m) => m.status === "APPROVED").length;
      const pending = f.members.filter((m) => m.status === "PENDING").length;
      const draft = f.members.filter((m) => m.status === "DRAFT").length;
      return {
        "Family Code": f.familyCode,
        "Family Name": f.familyName,
        "Family Head": f.headName,
        "Ward / Area": f.wardOrArea || "",
        "Primary Phone": f.primaryPhone || "",
        "Total Members": total,
        Approved: approved,
        Pending: pending,
        Draft: draft,
        "Completion Status":
          total === 0
            ? "Not Started"
            : approved === total
              ? "Complete"
              : "In Progress",
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Family Completion");

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "EXPORT_REPORT",
      entityType: "FAMILY",
      details: { reportType: "families", format, rowCount: rows.length },
    });

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="mahall-family-completion.csv"`,
        },
      });
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(buf, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="mahall-family-completion.xlsx"`,
      },
    });
  }

  const where = buildDirectoryWhereClause({
    q: sp.get("q") || undefined,
    profession: sp.get("profession") || undefined,
    jobCategory: sp.get("jobCategory") || undefined,
    educationType: sp.get("educationType") || undefined,
    course: sp.get("course") || undefined,
    specialisation: sp.get("specialisation") || undefined,
    institution: sp.get("institution") || undefined,
    skill: sp.get("skill") || undefined,
    skillCategory: sp.get("skillCategory") || undefined,
    language: sp.get("language") || undefined,
    location: sp.get("location") || undefined,
    outsideKerala: sp.get("outsideKerala") === "true",
    bloodGroup: sp.get("bloodGroup") || undefined,
    occupationType: (sp.get("occupationType") as OccupationType) || undefined,
    status: (sp.get("status") as MemberStatus | "ALL") || "ALL",
  });

  const members = await prisma.member.findMany({
    where,
    include: memberFullInclude,
    orderBy: [{ family: { familyCode: "asc" } }, { fullName: "asc" }],
  });

  const rows = members.map((m) => ({
    "Family Code": m.family.familyCode,
    "Family Name": m.family.familyName,
    "Full Name": m.fullName,
    Gender: m.gender,
    "Marital Status": m.maritalStatus,
    "Date of Birth": formatDate(m.dateOfBirth),
    "Blood Group": m.bloodGroup || "",
    "WhatsApp Number": m.whatsappNumber || "",
    "Mobile Number": m.mobileNumber || "",
    "Occupation Type": m.occupationType,
    Profession: m.primaryProfession || "",
    "Job Category": m.primaryJobCategory || "",
    Organization: m.primaryOrganization || "",
    "Job Location": m.primaryJobLocation || "",
    "Experience (Years)": m.totalExperienceYears ?? "",
    Education: m.educations
      .map(
        (e) =>
          `${e.courseName}${e.specialisation ? ` (${e.specialisation})` : ""} - ${e.institutionName || e.educationTypeName}`
      )
      .join("; "),
    Skills: m.skills.map((s) => s.skill.name).join(", "),
    Languages: m.languages.map((l) => l.language.name).join(", "),
    Status: m.status,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mahall HR Directory");

  await logActivity({
    actorRole: "ADMIN",
    actorId: session.userId,
    actorLabel: session.name,
    adminUserId: session.userId,
    action: "EXPORT_REPORT",
    entityType: "MEMBER",
    details: { reportType: "members", format, rowCount: rows.length },
  });

  if (format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(ws);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="mahall-hr-directory.csv"`,
      },
    });
  }

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="mahall-hr-directory.xlsx"`,
    },
  });
}
