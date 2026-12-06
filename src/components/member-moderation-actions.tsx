"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MemberModerationActions({
  memberId,
  currentStatus,
}: {
  memberId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function decide(action: "APPROVE" | "REJECT") {
    let rejectionReason: string | undefined;
    if (action === "REJECT") {
      const reason = prompt("Enter revision / rejection reason:");
      if (reason === null) return;
      rejectionReason = reason;
    }
    setLoading(true);
    const res = await fetch(`/api/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moderationAction: action,
        rejectionReason,
      }),
    });
    setLoading(false);
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {currentStatus !== "APPROVED" && (
        <Button
          size="sm"
          onClick={() => decide("APPROVE")}
          disabled={loading}
        >
          <CheckCircle2 className="h-4 w-4" />
          Approve Entry
        </Button>
      )}
      {currentStatus !== "REJECTED" && (
        <Button
          size="sm"
          variant="outline"
          className="text-red-600 border-red-200 hover:bg-red-50"
          onClick={() => decide("REJECT")}
          disabled={loading}
        >
          <XCircle className="h-4 w-4" />
          Reject / Request Revision
        </Button>
      )}
    </div>
  );
}
