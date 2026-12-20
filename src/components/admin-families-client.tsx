"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileUp,
  Home,
  KeyRound,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";

const wardOptions = ["Ward 1", "Ward 2", "Ward 3", "Ward 4"];

export interface AdminFamilyRow {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  wardOrArea: string | null;
  primaryPhone: string | null;
  isActive: boolean;
  stats: {
    totalMembers: number;
    approvedCount: number;
    pendingCount: number;
    draftCount: number;
    rejectedCount: number;
    completionStatus: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETE";
  };
}

export function AdminFamiliesClient({
  initialFamilies,
  pagination,
}: {
  initialFamilies: AdminFamilyRow[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    initialQuery: string;
  };
}) {
  const router = useRouter();
  const [search, setSearch] = useState(pagination.initialQuery);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedFamilyRegistrationLink, setCopiedFamilyRegistrationLink] = useState(false);
  const [editingFamily, setEditingFamily] = useState<AdminFamilyRow | null>(null);
  const [editForm, setEditForm] = useState({
    familyName: "",
    headName: "",
    wardOrArea: "",
    primaryPhone: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [deletingFamilyId, setDeletingFamilyId] = useState<string | null>(null);

  function copyPublicFormLink() {
    const url = `${window.location.origin}/submit`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  function copyFamilyRegistrationLink() {
    const url = `${window.location.origin}/register-family`;
    navigator.clipboard.writeText(url);
    setCopiedFamilyRegistrationLink(true);
    setTimeout(() => setCopiedFamilyRegistrationLink(false), 2500);
  }

  // Create form state
  const [familyCode, setFamilyCode] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [headName, setHeadName] = useState("");
  const [wardOrArea, setWardOrArea] = useState("");
  const [address, setAddress] = useState("");
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [passcode, setPasscode] = useState("123456");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [defaultPasscode, setDefaultPasscode] = useState("123456");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);

  function navigateFamilies(nextQ: string, nextPage: number) {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    router.push(qs ? `/admin/families?${qs}` : "/admin/families");
  }

  const filtered = initialFamilies;

  async function handleCreateFamily(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/families", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyCode: familyCode.trim() || undefined,
          familyName,
          headName,
          wardOrArea: wardOrArea || null,
          address: address || null,
          primaryPhone: primaryPhone || null,
          passcode,
          consentGiven: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Failed to create family.");
        setCreating(false);
        return;
      }
      setFamilyCode("");
      setFamilyName("");
      setHeadName("");
      setWardOrArea("");
      setAddress("");
      setPrimaryPhone("");
      setShowCreate(false);
      setCreating(false);
      router.refresh();
    } catch {
      setCreateError("Network error.");
      setCreating(false);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);

    const fd = new FormData();
    fd.append("file", importFile);
    fd.append("defaultPasscode", defaultPasscode);

    const res = await fetch("/api/families/import", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setImporting(false);
    if (!res.ok) {
      setImportResult(data.error || "Import failed.");
      return;
    }

    setImportResult(
      `Imported ${data.createdFamilies} families and ${data.createdMembers} members.${
        data.errors?.length ? ` (${data.errors.length} rows skipped)` : ""
      }`
    );
    setImportFile(null);
    router.refresh();
  }

  async function resetPasscode(familyId: string, code: string) {
    const newPasscode = prompt(
      `Enter new passcode for ${code} (min 4 characters):`
    );
    if (!newPasscode || newPasscode.trim().length < 4) return;
    const res = await fetch(`/api/families/${familyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPasscode: newPasscode.trim() }),
    });
    if (res.ok) {
      alert(`Passcode updated for ${code}.`);
    }
  }

  async function toggleActive(family: AdminFamilyRow) {
    await fetch(`/api/families/${family.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !family.isActive }),
    });
    router.refresh();
  }

  async function deleteFamily(family: AdminFamilyRow) {
    const confirmed = window.confirm(
      `Permanently delete ${family.familyName} (${family.familyCode}) and all its member records?`
    );
    if (!confirmed) return;

    setDeletingFamilyId(family.id);
    try {
      const response = await fetch(`/api/families/${family.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        window.alert(data.error || "Failed to delete family.");
        return;
      }
      router.refresh();
    } catch {
      window.alert("Could not connect to the server. Please try again.");
    } finally {
      setDeletingFamilyId(null);
    }
  }

  function openEditModal(family: AdminFamilyRow) {
    setEditingFamily(family);
    setEditForm({
      familyName: family.familyName,
      headName: family.headName,
      wardOrArea: family.wardOrArea ?? "",
      primaryPhone: family.primaryPhone ?? "",
    });
    setEditError("");
  }

  async function handleUpdateFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!editingFamily) return;
    setEditError("");
    setEditSaving(true);
    try {
      const res = await fetch(`/api/families/${editingFamily.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyName: editForm.familyName,
          headName: editForm.headName,
          wardOrArea: editForm.wardOrArea || null,
          primaryPhone: editForm.primaryPhone || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update family.");
        return;
      }
      setEditingFamily(null);
      router.refresh();
    } catch {
      setEditError("Failed to update family.");
    } finally {
      setEditSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Family Management
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Register families with their primary mobile number, track
            completion, or share the public member form link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={copyFamilyRegistrationLink}>
            {copiedFamilyRegistrationLink ? (
              <>
                <Check className="h-4 w-4" />
                Copied /register-family Link
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Family Registration Link
              </>
            )}
          </Button>
          <Button variant="secondary" onClick={copyPublicFormLink}>
            {copiedLink ? (
              <>
                <Check className="h-4 w-4" />
                Copied /submit Link
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Public Member Link
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setShowImport(!showImport);
              setShowCreate(false);
            }}
          >
            <FileUp className="h-4 w-4" />
            Import CSV / Excel
          </Button>
          <Button
            onClick={() => {
              setShowCreate(!showCreate);
              setShowImport(false);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Family
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
        <div className="flex items-start gap-2 text-slate-700">
          <Link2 className="h-4 w-4 text-[#064E3B] shrink-0" />
          <div className="space-y-1.5">
            <p>
              Public Family Registration Link:{" "}
              <Link href="/register-family" target="_blank" className="font-semibold text-[#064E3B] underline">
                /register-family
              </Link>{" "}
              — Families submit their house number and contact details for admin review.
            </p>
            <p>
              Public Member Submission Link:{" "}
              <Link href="/submit" target="_blank" className="font-semibold text-[#064E3B] underline">
                /submit
              </Link>{" "}
              — Families verify with their primary phone number and submit member data.
            </p>
          </div>
        </div>
      </div>

      {/* Create Family Panel */}
      {showCreate && (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Register New Family Account</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <form
              onSubmit={handleCreateFamily}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <Label>Family Access Code (optional)</Label>
                <Input
                  placeholder="Auto-generated if blank (e.g. MHL-1006)"
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                />
              </div>
              <div>
                <Label>Family Name *</Label>
                <Input
                  placeholder="e.g. Puthenpura House"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Family Head Name *</Label>
                <Input
                  placeholder="e.g. Ibrahim Kutty"
                  value={headName}
                  onChange={(e) => setHeadName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Ward / Area</Label>
                <Select
                  value={wardOrArea}
                  onChange={(e) => setWardOrArea(e.target.value)}
                >
                  <option value="">Select ward</option>
                  {wardOptions.map((ward) => (
                    <option key={ward} value={ward}>{ward}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Primary Mobile Number *</Label>
                <Input
                  type="tel"
                  placeholder="e.g. 9847011223"
                  value={primaryPhone}
                  onChange={(e) => setPrimaryPhone(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Family Login Passcode *</Label>
                <Input
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  minLength={4}
                  required
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <Label>Address</Label>
                <Input
                  placeholder="Full residential address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              {createError && (
                <p className="sm:col-span-2 lg:col-span-3 text-sm text-red-600">
                  {createError}
                </p>
              )}
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create Family"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Import CSV / Excel Panel */}
      {showImport && (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Import Families &amp; Members (CSV or Excel)</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <p className="text-xs text-slate-600">
              Expected columns (case-insensitive):{" "}
              <code>familyCode</code>, <code>familyName</code>,{" "}
              <code>headName</code>, <code>wardOrArea</code>,{" "}
              <code>memberName</code>, <code>gender</code>,{" "}
              <code>profession</code>, <code>jobCategory</code>,{" "}
              <code>jobLocation</code>, <code>course</code>,{" "}
              <code>bloodGroup</code>, <code>whatsapp</code>.
            </p>
            <form
              onSubmit={handleImport}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
            >
              <div>
                <Label>Spreadsheet File (.csv, .xlsx)</Label>
                <Input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  required
                />
              </div>
              <div>
                <Label>Default Passcode for Imported Families</Label>
                <Input
                  value={defaultPasscode}
                  onChange={(e) => setDefaultPasscode(e.target.value)}
                  minLength={4}
                />
              </div>
              <Button type="submit" disabled={importing || !importFile}>
                {importing ? "Importing..." : "Upload & Import"}
              </Button>
            </form>
            {importResult && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-[#064E3B]">
                {importResult}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigateFamilies(search, 1);
        }}
        className="flex items-center gap-2 max-w-lg"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <Input
            className="pl-9"
            placeholder="Search families by name, primary phone, head, or ward..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Family</th>
                <th className="px-4 py-3 font-medium">Family Head</th>
                <th className="px-4 py-3 font-medium">Ward / Area</th>
                <th className="px-4 py-3 font-medium">Members</th>
                <th className="px-4 py-3 font-medium">Data Completion</th>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Home className="h-4 w-4 text-[#064E3B] shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {f.familyName}
                        </p>
                        <p className="text-xs text-slate-500">{f.familyCode}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p>{f.headName}</p>
                    {f.primaryPhone && (
                      <p className="text-xs text-slate-500">{f.primaryPhone}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {f.wardOrArea || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/directory?q=${encodeURIComponent(
                        f.familyCode
                      )}&status=ALL`}
                      className="inline-flex items-center gap-1 text-slate-800 font-medium hover:text-[#064E3B]"
                    >
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {f.stats.totalMembers}
                    </Link>
                    <p className="text-[11px] text-slate-500">
                      {f.stats.approvedCount} approved · {f.stats.pendingCount}{" "}
                      pending
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {f.stats.completionStatus === "COMPLETE" ? (
                      <Badge variant="success">Complete</Badge>
                    ) : f.stats.completionStatus === "IN_PROGRESS" ? (
                      <Badge variant="warning">In Progress</Badge>
                    ) : (
                      <Badge variant="secondary">Not Started</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(f)}
                      className="cursor-pointer"
                    >
                      {f.isActive ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="destructive">Disabled</Badge>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(f)}
                        title="Edit Family"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => deleteFamily(f)}
                        disabled={deletingFamilyId === f.id}
                        title="Delete Family"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingFamilyId === f.id ? "Deleting…" : "Delete"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetPasscode(f.id, f.familyCode)}
                        title="Reset Family Passcode"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset Passcode
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-slate-500">
            Showing page {pagination.page} of {pagination.totalPages} (
            {pagination.total} families)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => navigateFamilies(search, pagination.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => navigateFamilies(search, pagination.page + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
      {editingFamily && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">
                Edit Family ({editingFamily.familyCode})
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingFamily(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateFamily} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-familyName">Family / House Name *</Label>
                    <Input
                      id="edit-familyName"
                      value={editForm.familyName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, familyName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-headName">Head of Family *</Label>
                    <Input
                      id="edit-headName"
                      value={editForm.headName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, headName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-wardOrArea">Ward / Area</Label>
                    <Select
                      id="edit-wardOrArea"
                      value={editForm.wardOrArea}
                      onChange={(e) =>
                        setEditForm({ ...editForm, wardOrArea: e.target.value })
                      }
                    >
                      <option value="">Select ward</option>
                      {!wardOptions.includes(editForm.wardOrArea) && editForm.wardOrArea && (
                        <option value={editForm.wardOrArea}>{editForm.wardOrArea}</option>
                      )}
                      {wardOptions.map((ward) => (
                        <option key={ward} value={ward}>{ward}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-primaryPhone">Primary Phone</Label>
                    <Input
                      id="edit-primaryPhone"
                      value={editForm.primaryPhone}
                      onChange={(e) =>
                        setEditForm({ ...editForm, primaryPhone: e.target.value })
                      }
                    />
                  </div>
                </div>
                {editError && (
                  <p className="text-sm text-red-600">{editError}</p>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingFamily(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={editSaving}>
                    {editSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
