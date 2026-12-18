import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashSecret } from "@/lib/auth";
import { publicFamilyRegistrationSchema } from "@/lib/validators";
import { normalizePhoneKey } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = publicFamilyRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check the form." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    // Quietly accept honeypot submissions without creating a family.
    if (data.website) return NextResponse.json({ received: true }, { status: 201 });

    const familyCode = data.familyCode.toUpperCase();
    const primaryPhoneNormalized = normalizePhoneKey(data.primaryPhone);
    if (!/^\d{10}$/.test(primaryPhoneNormalized) || data.primaryPhone !== primaryPhoneNormalized) {
      return NextResponse.json(
        { error: "Enter a 10-digit mobile number using English digits." },
        { status: 400 }
      );
    }

    const [existingCode, existingPhone] = await Promise.all([
      prisma.family.findUnique({
        where: { familyCode },
        select: { id: true },
      }),
      prisma.family.findUnique({
        where: { primaryPhoneNormalized },
        select: { id: true },
      }),
    ]);
    if (existingCode || existingPhone) {
      return NextResponse.json(
        { error: "This house number or mobile number is already registered." },
        { status: 409 }
      );
    }

    const passcodeHash = await hashSecret(randomBytes(32).toString("hex"));
    await prisma.family.create({
      data: {
        familyCode,
        familyName: data.familyName,
        headName: data.headName,
        wardOrArea: data.wardOrArea,
        primaryPhone: data.primaryPhone,
        primaryPhoneNormalized,
        passcodeHash,
        isActive: false,
      },
      select: { id: true },
    });

    revalidateTag("analytics", { expire: 0 });
    return NextResponse.json({ received: true }, { status: 201 });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This house number or mobile number is already registered." },
        { status: 409 }
      );
    }

    console.error("Public family registration error:", error);
    return NextResponse.json(
      { error: "We could not submit the family details. Please try again." },
      { status: 500 }
    );
  }
}
