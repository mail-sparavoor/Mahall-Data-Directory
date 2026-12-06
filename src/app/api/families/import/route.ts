import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession, hashSecret } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { detectOutsideKerala, normalizePhoneKey } from "@/lib/utils";
import { Gender, OccupationType } from "@prisma/client";

function normalizeGender(val: string | undefined): Gender {
  const s = (val || "").trim().toUpperCase();
  if (s.startsWith("F")) return "FEMALE";
  if (s.startsWith("O")) return "OTHER";
  return "MALE";
}

function normalizeOccupationType(val: string | undefined): OccupationType {
  const s = (val || "").trim().toUpperCase();
  if (s === "WORKING") return "WORKING";
  if (s === "STUDYING" || s === "STUDENT") return "STUDYING";
  if (s === "BOTH") return "BOTH";
  return "NEITHER";
}

export async function POST(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const defaultPasscode = String(
      formData.get("defaultPasscode") || "123456"
    ).trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a CSV or Excel (.xlsx) file." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json(
        { error: "The uploaded spreadsheet has no sheets." },
        { status: 400 }
      );
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheetName],
      { defval: "" }
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "The uploaded file contains no data rows." },
        { status: 400 }
      );
    }

    const passcodeHash = await hashSecret(
      defaultPasscode.length >= 4 ? defaultPasscode : "123456"
    );

    let createdFamilies = 0;
    let createdMembers = 0;
    const errors: string[] = [];

    // Preload existing families in 1 query to avoid N+1 lookups per row
    const existingFamilies = await prisma.family.findMany({
      select: { id: true, familyCode: true, primaryPhoneNormalized: true },
    });
    const byCode = new Map<string, string>();
    const byPhone = new Map<string, string>();
    for (const f of existingFamilies) {
      byCode.set(f.familyCode.toUpperCase(), f.id);
      if (f.primaryPhoneNormalized) byPhone.set(f.primaryPhoneNormalized, f.id);
    }
    let nextFamilySeq = 1001 + existingFamilies.length;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const getVal = (...keys: string[]) => {
        for (const k of keys) {
          const foundKey = Object.keys(row).find(
            (rk) => rk.trim().toLowerCase() === k.toLowerCase()
          );
          if (foundKey && String(row[foundKey]).trim()) {
            return String(row[foundKey]).trim();
          }
        }
        return "";
      };

      const familyCode = getVal("familyCode", "family_code", "Family Code", "Family ID").toUpperCase();
      const familyName = getVal("familyName", "family_name", "Family Name");
      const headName = getVal("headName", "head_name", "Family Head", "Head Name");
      const wardOrArea = getVal("wardOrArea", "ward", "Ward", "Area");
      const primaryPhone = getVal("primaryPhone", "phone", "Family Phone");
      const memberName = getVal("memberName", "fullName", "Full Name", "Member Name");

      if (!familyName && !familyCode) {
        errors.push(`Row ${i + 2}: Missing familyCode or familyName.`);
        continue;
      }

      const primaryPhoneNorm = normalizePhoneKey(primaryPhone);
      let familyId =
        (familyCode ? byCode.get(familyCode) : undefined) ??
        (primaryPhoneNorm ? byPhone.get(primaryPhoneNorm) : undefined);

      if (!familyId) {
        let finalCode = familyCode;
        if (!finalCode) {
          while (byCode.has(`MHL-${nextFamilySeq}`)) {
            nextFamilySeq++;
          }
          finalCode = `MHL-${nextFamilySeq++}`;
        }
        const createdFam = await prisma.family.create({
          data: {
            familyCode: finalCode,
            familyName: familyName || `Family ${finalCode}`,
            headName: headName || memberName || "Family Head",
            wardOrArea: wardOrArea || null,
            primaryPhone: primaryPhone || null,
            primaryPhoneNormalized: primaryPhoneNorm || null,
            passcodeHash,
            isActive: true,
            consentGiven: true,
            consentAt: new Date(),
          },
          select: { id: true, familyCode: true, primaryPhoneNormalized: true },
        });
        familyId = createdFam.id;
        byCode.set(createdFam.familyCode.toUpperCase(), familyId);
        if (createdFam.primaryPhoneNormalized) {
          byPhone.set(createdFam.primaryPhoneNormalized, familyId);
        }
        createdFamilies++;
      }

      if (memberName) {
        const profession = getVal("profession", "Profession", "Job Name");
        const jobCategory = getVal("jobCategory", "Job Category");
        const location = getVal("jobLocation", "location", "Job Location");
        const organization = getVal("organization", "Organization");
        const course = getVal("course", "Course", "Education");
        const eduType = getVal("educationType", "Education Type") || "Undergraduate";
        const specialisation = getVal("specialisation", "Specialisation");
        const institution = getVal("institution", "Institution");
        const bloodGroup = getVal("bloodGroup", "Blood Group");
        const whatsapp = getVal("whatsapp", "whatsappNumber", "WhatsApp");
        const occType = normalizeOccupationType(
          getVal("occupationType", "Occupation Type") ||
            (profession ? "WORKING" : course ? "STUDYING" : "NEITHER")
        );

        await prisma.member.create({
          data: {
            familyId,
            fullName: memberName,
            gender: normalizeGender(getVal("gender", "Gender")),
            whatsappNumber: whatsapp || null,
            bloodGroup: bloodGroup || null,
            occupationType: occType,
            primaryProfession: profession || null,
            primaryJobCategory: jobCategory || null,
            primaryOrganization: organization || null,
            primaryJobLocation: location || null,
            isOutsideKerala: detectOutsideKerala(location),
            status: "APPROVED",
            consentGiven: true,
            consentAt: new Date(),
            submittedAt: new Date(),
            reviewedAt: new Date(),
            occupations: profession
              ? {
                  create: [
                    {
                      professionName: profession,
                      jobCategoryName: jobCategory || null,
                      organization: organization || null,
                      jobLocation: location || null,
                      isCurrent: true,
                    },
                  ],
                }
              : undefined,
            educations: course
              ? {
                  create: [
                    {
                      educationTypeName: eduType,
                      courseName: course,
                      specialisation: specialisation || null,
                      institutionName: institution || null,
                      qualificationStatus: "COMPLETED",
                    },
                  ],
                }
              : undefined,
          },
        });
        createdMembers++;
      }
    }

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "IMPORT_FAMILIES",
      entityType: "FAMILY",
      details: {
        fileName: file.name,
        createdFamilies,
        createdMembers,
        errorCount: errors.length,
      },
    });

    revalidateTag("analytics", { expire: 0 });
    return NextResponse.json({
      createdFamilies,
      createdMembers,
      errors,
    });
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json(
      { error: "Failed to parse or import file." },
      { status: 500 }
    );
  }
}
