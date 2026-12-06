import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizePhoneKey } from "@/lib/utils";
import { signPublicSubmissionToken } from "@/lib/auth";

const verifySchema = z.object({
  primaryPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid primary mobile number."),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid phone number." },
        { status: 400 }
      );
    }

    const normalized = normalizePhoneKey(parsed.data.primaryPhone);
    if (normalized.length < 7) {
      return NextResponse.json(
        { error: "Please enter a valid primary mobile number." },
        { status: 400 }
      );
    }

    const family = await prisma.family.findFirst({
      where: {
        isActive: true,
        OR: [
          { primaryPhoneNormalized: normalized },
          { primaryPhone: parsed.data.primaryPhone.trim() },
        ],
      },
      select: {
        id: true,
        familyName: true,
        headName: true,
        wardOrArea: true,
      },
    });

    if (!family) {
      return NextResponse.json(
        {
          error:
            "No registered active family was found with this primary number. Please check the number or contact the Mahall Admin.",
        },
        { status: 404 }
      );
    }

    const submissionToken = await signPublicSubmissionToken(
      family.id,
      family.familyName
    );

    return NextResponse.json({
      family: {
        familyName: family.familyName,
        headName: family.headName,
        wardOrArea: family.wardOrArea,
      },
      submissionToken,
    });
  } catch (err) {
    console.error("Verify family error:", err);
    return NextResponse.json(
      { error: "Unable to verify family right now." },
      { status: 500 }
    );
  }
}
