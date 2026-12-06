import { cache } from "react";
import { unstable_cache } from "next/cache";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "mahall_hr_session";

export type SessionPayload =
  | {
      role: "ADMIN";
      userId: string;
      name: string;
      email: string;
    }
  | {
      role: "FAMILY_HEAD";
      familyId: string;
      familyCode: string;
      familyName: string;
      headName: string;
    };

function getSessionSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "mahall-hr-directory-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashSecret(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifySecret(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecret());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (payload.role === "ADMIN" && typeof payload.userId === "string") {
      return {
        role: "ADMIN",
        userId: payload.userId,
        name: String(payload.name ?? ""),
        email: String(payload.email ?? ""),
      };
    }
    if (
      payload.role === "FAMILY_HEAD" &&
      typeof payload.familyId === "string"
    ) {
      return {
        role: "FAMILY_HEAD",
        familyId: payload.familyId,
        familyCode: String(payload.familyCode ?? ""),
        familyName: String(payload.familyName ?? ""),
        headName: String(payload.headName ?? ""),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

const getCachedAdminStatus = unstable_cache(
  async (userId: string) => {
    return prisma.adminUser.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true, name: true, email: true },
    });
  },
  ["verified-admin-actor"],
  { revalidate: 30, tags: ["session-actors"] }
);

const getCachedFamilyStatus = unstable_cache(
  async (familyId: string) => {
    return prisma.family.findUnique({
      where: { id: familyId },
      select: {
        id: true,
        isActive: true,
        familyCode: true,
        familyName: true,
        headName: true,
      },
    });
  },
  ["verified-family-actor"],
  { revalidate: 30, tags: ["session-actors"] }
);

/**
 * Verifies session AND confirms user/family is still active in PostgreSQL.
 * Memoized per-request with React cache() so layout + page never duplicate work.
 */
export const getVerifiedSession = cache(
  async (): Promise<SessionPayload | null> => {
    const session = await getSession();
    if (!session) return null;

    if (session.role === "ADMIN") {
      const admin = await getCachedAdminStatus(session.userId);
      if (!admin || !admin.isActive) return null;
      return {
        role: "ADMIN",
        userId: admin.id,
        name: admin.name,
        email: admin.email,
      };
    }

    const family = await getCachedFamilyStatus(session.familyId);
    if (!family || !family.isActive) return null;
    return {
      role: "FAMILY_HEAD",
      familyId: family.id,
      familyCode: family.familyCode,
      familyName: family.familyName,
      headName: family.headName,
    };
  }
);

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export interface PublicSubmissionTokenPayload {
  purpose: "PUBLIC_SUBMIT";
  familyId: string;
  familyName: string;
}

export async function signPublicSubmissionToken(
  familyId: string,
  familyName: string
): Promise<string> {
  return new SignJWT({
    purpose: "PUBLIC_SUBMIT",
    familyId,
    familyName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getSessionSecret());
}

export async function verifyPublicSubmissionToken(
  token: string | undefined
): Promise<PublicSubmissionTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (
      payload.purpose === "PUBLIC_SUBMIT" &&
      typeof payload.familyId === "string"
    ) {
      return {
        purpose: "PUBLIC_SUBMIT",
        familyId: payload.familyId,
        familyName: String(payload.familyName ?? ""),
      };
    }
    return null;
  } catch {
    return null;
  }
}
