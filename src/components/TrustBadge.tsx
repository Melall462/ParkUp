import Link from "next/link";
import { trustTier } from "@/lib/trust";
import type { TrustScore } from "@/lib/types";

export function TrustBadge({
  trust,
  compact = false,
  floating = false,
}: {
  trust: TrustScore | undefined;
  compact?: boolean;
  /** Laid over a photo: opaque background and a soft shadow. */
  floating?: boolean;
}) {
  if (!trust) return null;
  const tier = trustTier(trust.score, trust.review_count);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        floating ? `${tier.floatingClassName} shadow-sm backdrop-blur-sm` : tier.className
      }`}
      title={`Trust score ${trust.score}/100`}
    >
      <ShieldIcon />
      {trust.score}
      {!compact && <span className="font-medium">· {tier.label}</span>}
    </span>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(Math.round(rating))}
      <span className="text-slate-300">{"★".repeat(5 - Math.round(rating))}</span>
    </span>
  );
}

export function UserChip({
  id,
  name,
  avatar,
  trust,
}: {
  id: string;
  name: string;
  avatar: string | null;
  trust?: TrustScore;
}) {
  return (
    <Link href={`/profile/${id}`} className="flex items-center gap-3 hover:opacity-80">
      <Avatar name={name} url={avatar} />
      <span className="flex flex-col">
        <span className="font-semibold text-slate-900">{name}</span>
        <span className="flex items-center gap-2 text-xs text-slate-500">
          <TrustBadge trust={trust} />
          {trust && trust.review_count > 0 && (
            <span>
              ★ {trust.avg_rating} ({trust.review_count})
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}

export function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="grid place-items-center rounded-full bg-brand/15 font-semibold text-brand"
      style={{ width: size, height: size }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M8 1.2 2.5 3.3v4.1c0 3.4 2.3 6.2 5.5 7.4 3.2-1.2 5.5-4 5.5-7.4V3.3L8 1.2Zm2.9 5.1-3.4 3.6a.7.7 0 0 1-1 0L4.9 8.3a.7.7 0 1 1 1-1l1.1 1.1 2.9-3a.7.7 0 1 1 1 .9Z" />
    </svg>
  );
}
