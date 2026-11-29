import { trustTier } from "@/lib/trust";
import type { TrustScore } from "@/lib/types";

export function TrustBreakdown({ trust }: { trust: TrustScore }) {
  const tier = trustTier(trust.score, trust.review_count);
  const rows: [string, string, boolean][] = [
    ["Rating", trust.review_count ? `★ ${trust.avg_rating} from ${trust.review_count} review${trust.review_count === 1 ? "" : "s"}` : "No reviews yet", trust.review_count > 0],
    ["Completed stays", String(trust.completed_stays), trust.completed_stays > 0],
    ["Cancellations", String(trust.cancellations), trust.cancellations === 0],
    ["Email verified", trust.email_verified ? "Yes" : "No", trust.email_verified],
    ["Phone verified", trust.phone_verified ? "Yes" : "Not yet", trust.phone_verified],
    ["Profile photo", trust.has_photo ? "Yes" : "No", trust.has_photo],
    ["Member for", `${trust.member_days} day${trust.member_days === 1 ? "" : "s"}`, trust.member_days >= 30],
  ];
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trust score</p>
          <p className="text-3xl font-bold">{trust.score}<span className="text-base text-slate-400">/100</span></p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tier.className}`}>{tier.label}</span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand" style={{ width: `${trust.score}%` }} />
      </div>
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v, good]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-slate-600">{k}</dt>
            <dd className={good ? "font-medium text-slate-900" : "text-slate-500"}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-500">
        Built from reviews, completed stays, reliability, verification and account age.
      </p>
    </div>
  );
}
