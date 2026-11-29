import type { BookingStatus } from "@/lib/types";

const STYLES: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  declined: "bg-slate-100 text-slate-600",
  cancelled: "bg-slate-100 text-slate-600",
  completed: "bg-sky-100 text-sky-800",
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
