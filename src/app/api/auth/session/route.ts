import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, session });
}
