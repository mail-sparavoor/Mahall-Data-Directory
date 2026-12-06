"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils";

interface SettingsData {
  mahallName: string;
  showMobileToAdminOnly: boolean;
  allowWhatsappContact: boolean;
  allowPhoneContact: boolean;
  includePendingInDirectory: boolean;
  requireMemberConsent: boolean;
  visibleFieldsJson: {
    showDob: boolean;
    showBloodGroup: boolean;
    showOrganization: boolean;
    showWhatsapp: boolean;
    showMobile: boolean;
  };
}

interface ActivityLogRow {
  id: string;
  actorRole: string;
  actorLabel: string;
  action: string;
  entityType: string;
  createdAt: string;
}

export function AdminSettingsClient({
  initialSettings,
  activityLogs,
}: {
  initialSettings: SettingsData;
  activityLogs: ActivityLogRow[];
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<SettingsData>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg("Directory privacy and contact settings updated.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Settings &amp; Privacy Controls
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Control profile field visibility, contact permissions, and inspect
          activity logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#064E3B]" />
              Privacy &amp; Visibility Permissions
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label>Mahall / Directory Name</Label>
                <Input
                  value={settings.mahallName}
                  onChange={(e) =>
                    setSettings({ ...settings, mahallName: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2.5 pt-2">
                {[
                  {
                    key: "showMobileToAdminOnly" as const,
                    label: "Restrict mobile numbers to authorized Admins only",
                  },
                  {
                    key: "allowWhatsappContact" as const,
                    label: "Enable WhatsApp contact action in Directory",
                  },
                  {
                    key: "allowPhoneContact" as const,
                    label: "Enable Direct Phone Call action in Directory",
                  },
                  {
                    key: "includePendingInDirectory" as const,
                    label:
                      "Include pending entries in default Directory search",
                  },
                  {
                    key: "requireMemberConsent" as const,
                    label: "Require explicit consent before profile submission",
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#064E3B]"
                      checked={settings[item.key]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          [item.key]: e.target.checked,
                        })
                      }
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Visible Profile Fields
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: "showDob" as const, label: "Date of Birth / Age" },
                    { key: "showBloodGroup" as const, label: "Blood Group" },
                    {
                      key: "showOrganization" as const,
                      label: "Organization Name",
                    },
                    { key: "showWhatsapp" as const, label: "WhatsApp Number" },
                    { key: "showMobile" as const, label: "Mobile Number" },
                  ].map((field) => (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#064E3B]"
                        checked={settings.visibleFieldsJson[field.key]}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            visibleFieldsJson: {
                              ...settings.visibleFieldsJson,
                              [field.key]: e.target.checked,
                            },
                          })
                        }
                      />
                      {field.label}
                    </label>
                  ))}
                </div>
              </div>

              {savedMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-[#064E3B]">
                  {savedMsg}
                </div>
              )}

              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Recent Activity Logs</CardTitle>
          </CardHeader>
          <CardContent className="pt-3 max-h-[520px] overflow-y-auto divide-y divide-slate-100">
            {activityLogs.map((log) => (
              <div key={log.id} className="py-2.5 text-xs space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    {log.action}
                  </span>
                  <span className="text-slate-400">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
                <p className="text-slate-600">
                  {log.actorLabel} ({log.actorRole}) · {log.entityType}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
