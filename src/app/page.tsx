import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role === "ADMIN") {
    redirect("/admin");
  }
  redirect("/family");
}
