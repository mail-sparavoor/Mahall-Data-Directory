"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  ChevronRight,
  Clock,
  GraduationCap,
  Home,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface AnalyticsPayload {
  keyStats: {
    totalFamilies: number;
    totalMembers: number;
    workingCount: number;
    studyingCount: number;
    bothCount: number;
    neitherCount: number;
    pendingApprovalCount: number;
    outsideKeralaCount: number;
    pendingSuggestionsCount: number;
  };
  professional: {
    byProfession: Array<{ name: string; count: number }>;
    byJobCategory: Array<{ name: string; count: number }>;
    byLocation: Array<{ name: string; count: number }>;
    byExperience: Array<{ name: string; bucket: string; count: number }>;
  };
  educational: {
    byEducationType: Array<{ name: string; count: number }>;
    byCourse: Array<{ name: string; count: number }>;
    bySpecialisation: Array<{ name: string; count: number }>;
    byInstitution: Array<{ name: string; count: number }>;
  };
  skills: {
    bySkill: Array<{ name: string; count: number }>;
    bySkillCategory: Array<{ name: string; count: number }>;
    byExpertise: Array<{ name: string; count: number }>;
  };
}

function ClickableStatList({
  title,
  items,
  buildHref,
}: {
  title: string;
  items: Array<{ name: string; count: number }>;
  buildHref: (name: string) => string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-800">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No records yet</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <Link
                key={item.name}
                href={buildHref(item.name)}
                className="flex items-center justify-between py-2 text-sm hover:bg-slate-50 rounded px-1.5 -mx-1.5 transition-colors"
              >
                <span className="text-slate-700 truncate pr-2">
                  {item.name}
                </span>
                <span className="flex items-center gap-1 font-semibold text-[#064E3B] shrink-0">
                  {item.count}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AdminDashboardClient({ data }: { data: AnalyticsPayload }) {
  const router = useRouter();
  const { keyStats, professional, educational, skills } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Human Resource Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Click any statistic or bar below to open the filtered member
            directory.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {keyStats.pendingApprovalCount > 0 && (
            <Link href="/admin/directory?status=PENDING">
              <Badge variant="warning" className="py-1 px-2.5 cursor-pointer">
                <Clock className="h-3.5 w-3.5 mr-1" />
                {keyStats.pendingApprovalCount} Pending Member Review
              </Badge>
            </Link>
          )}
          {keyStats.pendingSuggestionsCount > 0 && (
            <Link href="/admin/master-data">
              <Badge variant="outline" className="py-1 px-2.5 cursor-pointer">
                <Sparkles className="h-3.5 w-3.5 mr-1 text-[#064E3B]" />
                {keyStats.pendingSuggestionsCount} Skill Suggestions
              </Badge>
            </Link>
          )}
        </div>
      </div>

      {/* Key Statistics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link href="/admin/families">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Total Families</span>
                <Home className="h-3.5 w-3.5 text-[#064E3B]" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.totalFamilies}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/directory?status=ALL">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Total Members</span>
                <Users className="h-3.5 w-3.5 text-[#064E3B]" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.totalMembers}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/directory?occupationType=WORKING">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Working</span>
                <Briefcase className="h-3.5 w-3.5 text-[#064E3B]" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.workingCount}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/directory?occupationType=STUDYING">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Students</span>
                <GraduationCap className="h-3.5 w-3.5 text-[#064E3B]" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.studyingCount}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/directory?occupationType=BOTH">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-slate-500 font-medium">
                Working &amp; Studying
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.bothCount}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/directory?occupationType=NEITHER">
          <Card className="hover:border-[#064E3B] transition-colors h-full">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-slate-500 font-medium">
                Unemployed / Other
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                {keyStats.neitherCount}
              </p>
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* Simple Bar Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Members by Job Category
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={professional.byJobCategory}
                layout="vertical"
                margin={{ left: 16, right: 20, top: 4, bottom: 4 }}
              >
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  fontSize={11}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#064E3B"
                  radius={[0, 4, 4, 0]}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.name) {
                      router.push(
                        `/admin/directory?jobCategory=${encodeURIComponent(
                          String(entry.name)
                        )}`
                      );
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most Common Skills</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={skills.bySkill.slice(0, 7)}
                layout="vertical"
                margin={{ left: 16, right: 20, top: 4, bottom: 4 }}
              >
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  fontSize={11}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#059669"
                  radius={[0, 4, 4, 0]}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.name) {
                      router.push(
                        `/admin/directory?skill=${encodeURIComponent(
                          String(entry.name)
                        )}`
                      );
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      {/* Professional Statistics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Professional Statistics
          </h2>
          <Link
            href="/admin/directory?outsideKerala=true"
            className="text-xs font-medium text-[#064E3B] hover:underline"
          >
            View Working Outside Kerala ({keyStats.outsideKeralaCount}) →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ClickableStatList
            title="By Profession"
            items={professional.byProfession}
            buildHref={(name) =>
              `/admin/directory?profession=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Job Category"
            items={professional.byJobCategory}
            buildHref={(name) =>
              `/admin/directory?jobCategory=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Location"
            items={professional.byLocation}
            buildHref={(name) =>
              `/admin/directory?location=${encodeURIComponent(name)}`
            }
          />
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-800">
                By Experience
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100">
                {professional.byExperience.map((exp) => (
                  <Link
                    key={exp.bucket}
                    href={`/admin/directory?experienceBucket=${exp.bucket}`}
                    className="flex items-center justify-between py-2 text-sm hover:bg-slate-50 rounded px-1.5 -mx-1.5"
                  >
                    <span className="text-slate-700">{exp.name}</span>
                    <span className="flex items-center gap-1 font-semibold text-[#064E3B]">
                      {exp.count}
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Educational Statistics */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Educational Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ClickableStatList
            title="By Education Type"
            items={educational.byEducationType}
            buildHref={(name) =>
              `/admin/directory?educationType=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Course"
            items={educational.byCourse}
            buildHref={(name) =>
              `/admin/directory?course=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Specialisation"
            items={educational.bySpecialisation}
            buildHref={(name) =>
              `/admin/directory?specialisation=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Institution"
            items={educational.byInstitution}
            buildHref={(name) =>
              `/admin/directory?institution=${encodeURIComponent(name)}`
            }
          />
        </div>
      </section>

      {/* Skills Statistics */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Skills &amp; Expertise Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ClickableStatList
            title="Most Common Skills"
            items={skills.bySkill}
            buildHref={(name) =>
              `/admin/directory?skill=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="By Skill Category"
            items={skills.bySkillCategory}
            buildHref={(name) =>
              `/admin/directory?skillCategory=${encodeURIComponent(name)}`
            }
          />
          <ClickableStatList
            title="Intermediate / Expert Skills"
            items={skills.byExpertise}
            buildHref={(name) =>
              `/admin/directory?skill=${encodeURIComponent(name)}`
            }
          />
        </div>
      </section>
    </div>
  );
}
