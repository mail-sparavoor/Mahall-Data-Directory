import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getVerifiedSession();
  if (session) {
    redirect(session.role === "ADMIN" ? "/admin" : "/family");
  }

  return <LoginForm fixedMode="ADMIN" />;
}
