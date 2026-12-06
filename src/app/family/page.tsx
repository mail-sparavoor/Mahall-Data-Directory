import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, FileEdit, UserPlus, Users } from "lucide-react";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MemberStatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function FamilyDashboardPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") redirect("/login");

  const family = await prisma.family.findUnique({
    where: { id: session.familyId },
    select: {
      id: true,
      familyCode: true,
      familyName: true,
      headName: true,
      wardOrArea: true,
      address: true,
      primaryPhone: true,
      members: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          fullName: true,
          status: true,
          occupationType: true,
          primaryProfession: true,
          primaryJobLocation: true,
          educations: {
            take: 1,
            orderBy: { createdAt: "asc" },
            select: { courseName: true },
          },
        },
      },
    },
  });

  if (!family) redirect("/login");

  const total = family.members.length;
  const approved = family.members.filter((m) => m.status === "APPROVED").length;
  const pending = family.members.filter((m) => m.status === "PENDING").length;
  const drafts = family.members.filter((m) => m.status === "DRAFT").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {family.familyName}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Primary Number:{" "}
            <span className="font-semibold text-slate-900">
              {family.primaryPhone || family.familyCode}
            </span>{" "}
            &middot; Head: {family.headName}
            {family.wardOrArea ? ` · ${family.wardOrArea}` : ""}
          </p>
        </div>
        <Link href="/family/members/new">
          <Button>
            <UserPlus className="h-4 w-4" />
            Add Family Member
          </Button>
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
              <span>Total Members</span>
              <Users className="h-4 w-4 text-[#064E3B]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {total}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
              <span>Approved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {approved}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
              <span>Pending Review</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {pending}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
              <span>Saved Drafts</span>
              <FileEdit className="h-4 w-4 text-slate-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {drafts}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Family Details Card */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <CardTitle>Family Information</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Family Name</p>
            <p className="font-medium text-slate-900">{family.familyName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Ward / Area</p>
            <p className="font-medium text-slate-900">
              {family.wardOrArea || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Primary Phone</p>
            <p className="font-medium text-slate-900">
              {family.primaryPhone || "—"}
            </p>
          </div>
          <div className="sm:col-span-3">
            <p className="text-xs text-slate-500">Address</p>
            <p className="font-medium text-slate-900">
              {family.address || "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Member Quick Overview */}
      <Card>
        <CardHeader className="border-b border-slate-100 flex-row items-center justify-between space-y-0">
          <CardTitle>Registered Family Members</CardTitle>
          <Link
            href="/family/members"
            className="text-sm font-medium text-[#064E3B] hover:underline"
          >
            Manage All
          </Link>
        </CardHeader>
        <CardContent className="pt-4">
          {family.members.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-slate-500">
                No family members added yet.
              </p>
              <Link href="/family/members/new">
                <Button size="sm">Add First Member</Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {family.members.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-slate-900">{m.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {m.primaryProfession ||
                        m.educations[0]?.courseName ||
                        m.occupationType}
                      {m.primaryJobLocation ? ` · ${m.primaryJobLocation}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <MemberStatusBadge status={m.status} />
                    <Link href={`/family/members/${m.id}/edit`}>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
