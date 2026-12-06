import { Badge } from "@/components/ui/badge";
import { MemberStatus, OccupationType } from "@prisma/client";

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  switch (status) {
    case "APPROVED":
      return <Badge variant="success">Approved</Badge>;
    case "PENDING":
      return <Badge variant="warning">Pending Review</Badge>;
    case "REJECTED":
      return <Badge variant="destructive">Needs Revision</Badge>;
    case "DRAFT":
    default:
      return <Badge variant="secondary">Draft</Badge>;
  }
}

export function OccupationTypeBadge({ type }: { type: OccupationType }) {
  switch (type) {
    case "WORKING":
      return <Badge variant="default">Working</Badge>;
    case "STUDYING":
      return <Badge variant="outline">Studying</Badge>;
    case "BOTH":
      return <Badge variant="default">Working &amp; Studying</Badge>;
    case "NEITHER":
    default:
      return <Badge variant="secondary">Other / Not Working</Badge>;
  }
}
