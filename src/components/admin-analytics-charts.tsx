"use client";

import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminAnalyticsChartsProps {
  byJobCategory: Array<{ name: string; count: number }>;
  bySkill: Array<{ name: string; count: number }>;
}

export function AdminAnalyticsCharts({
  byJobCategory,
  bySkill,
}: AdminAnalyticsChartsProps) {
  const router = useRouter();

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Members by Job Category</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={byJobCategory}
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
              data={bySkill.slice(0, 7)}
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
  );
}
