import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizePhoneKey } from "@/lib/utils";

const phoneCheckSchema = z.object({
  primaryPhone: z.string().regex(/^\d{10}$/, "Enter a 10-digit mobile number using English digits."),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = phoneCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid mobile number." },
        { status: 400 }
      );
    }

    const primaryPhoneNormalized = normalizePhoneKey(parsed.data.primaryPhone);
    const existingFamily = await prisma.family.findUnique({
      where: { primaryPhoneNormalized },
      select: { id: true },
    });

    if (existingFamily) {
      return NextResponse.json(
        { available: false, error: "This mobile number is already registered to a family." },
        { status: 409 }
      );
    }

    return NextResponse.json({ available: true });
  } catch (error) {
    console.error("Family phone check error:", error);
    return NextResponse.json(
      { error: "Could not check this mobile number. Please try again." },
      { status: 500 }
    );
  }
}
