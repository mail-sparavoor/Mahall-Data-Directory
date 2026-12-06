import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getVerifiedSession();
  if (session) {
    redirect(session.role === "ADMIN" ? "/admin" : "/family");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <LoginForm fixedMode="ADMIN" />
    </main>
  );
}
