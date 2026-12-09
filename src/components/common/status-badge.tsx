import { BadgeCheck, Clock, ShieldAlert, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PROPERTY_STATUS_LABELS,
  VERIFICATION_LABELS,
} from "@/lib/constants";

type V = "default" | "blue" | "orange" | "red" | "gray";

export function BookingStatusBadge({ status }: { status: keyof typeof BOOKING_STATUS_LABELS }) {
  const v: Record<string, V> = { pending: "orange", accepted: "blue", rejected: "red", awaiting_payment: "orange", confirmed: "default", cancelled: "gray" };
  return <Badge variant={v[status]}>{BOOKING_STATUS_LABELS[status]}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: keyof typeof PAYMENT_STATUS_LABELS }) {
  const v: Record<string, V> = { pending: "gray", processing: "orange", successful: "default", failed: "red", cancelled: "gray", expired: "gray" };
  return <Badge variant={v[status]}>{PAYMENT_STATUS_LABELS[status]}</Badge>;
}

export function PropertyStatusBadge({ status }: { status: keyof typeof PROPERTY_STATUS_LABELS }) {
  const v: Record<string, V> = { draft: "gray", pending_review: "orange", published: "default", rejected: "red", suspended: "red", archived: "gray" };
  return <Badge variant={v[status]}>{PROPERTY_STATUS_LABELS[status]}</Badge>;
}

export function VerificationBadge({ status, compact = false }: { status: keyof typeof VERIFICATION_LABELS; compact?: boolean }) {
  if (status === "verified")
    return (
      <Badge variant="default">
        <BadgeCheck /> {compact ? "Verified" : "Verified landlord"}
      </Badge>
    );
  if (status === "pending")
    return (
      <Badge variant="orange">
        <Clock /> Pending review
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="red">
        <ShieldAlert /> Not verified
      </Badge>
    );
  return (
    <Badge variant="gray">
      <ShieldQuestion /> Unverified
    </Badge>
  );
}
