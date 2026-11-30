import type { BookingStatus } from "@/lib/types";

const STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
  declined: "bg-slate-100 text-slate-600",
  cancelled: "bg-slate-100 text-slate-600",
  completed: "bg-slate-100 text-slate-700",
};
const LABELS: Record<BookingStatus, string> = {
  pending: "Awaiting host",
  approved: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
};

export function StatusPill({ status }: { status: BookingStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>{LABELS[status]}</span>;
}
