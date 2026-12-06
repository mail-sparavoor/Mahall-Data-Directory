import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPin, Pencil, UserPlus } from "lucide-react";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { directoryMemberSelect } from "@/lib/directory-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MemberStatusBadge,
  OccupationTypeBadge,
} from "@/components/status-badge";
import { DeleteMemberButton } from "@/components/delete-member-button";

export const dynamic = "force-dynamic";

export default async function FamilyMembersPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") redirect("/login");

  const members = await prisma.member.findMany({
    where: { familyId: session.familyId },
    select: directoryMemberSelect,
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Family Members
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Add, edit, save drafts, and submit member details for{" "}
            {session.familyName}.
          </p>
        </div>
        <Link href="/family/members/new">
          <Button>
            <UserPlus className="h-4 w-4" />
            Add Member
          </Button>
        </Link>
      </div>

      {members.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-600">
              You haven&apos;t added any family members yet.
            </p>
            <Link href="/family/members/new">
              <Button>Add First Family Member</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((m) => (
            <Card key={m.id}>
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {m.fullName}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.gender}
                      {m.bloodGroup ? ` · Blood Group ${m.bloodGroup}` : ""}
                    </p>
                  </div>
                  <MemberStatusBadge status={m.status} />
                </div>

                {m.status === "REJECTED" && m.rejectionReason && (
                  <p className="text-xs rounded-md bg-red-50 border border-red-200 px-2.5 py-1.5 text-red-700">
                    Revision note: {m.rejectionReason}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <OccupationTypeBadge type={m.occupationType} />
                  {m.primaryProfession && (
                    <Badge variant="outline">{m.primaryProfession}</Badge>
                  )}
                  {m.educations[0] && (
                    <Badge variant="outline">
                      {m.educations[0].courseName}
                    </Badge>
                  )}
                </div>

                {m.primaryJobLocation && (
                  <p className="flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {m.primaryJobLocation}
                  </p>
                )}

                {m.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {m.skills.slice(0, 4).map((s) => (
                      <Badge key={s.id} variant="secondary">
                        {s.skill.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link href={`/family/members/${m.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Profile
                    </Button>
                  </Link>
                  <DeleteMemberButton
                    memberId={m.id}
                    memberName={m.fullName}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
