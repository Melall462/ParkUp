import Link from "next/link";
import { ListingImage } from "./DrivewayArt";
import { TrustBadge } from "./TrustBadge";
import type { TrustScore } from "@/lib/types";

/** Image-first listing card used in search results and event results. */
export function ListingCard({
  id,
  href,
  title,
  photo,
  lines,
  price,
  priceUnit,
  trust,
  active,
  onHover,
  onSelect,
}: {
  id: string;
  href: string;
  title: string;
  photo: string | null;
  lines: string[];
  price: string;
  priceUnit: string;
  trust?: TrustScore;
  active?: boolean;
  onHover?: (id: string | null) => void;
  /** Plain clicks call this instead of navigating (ctrl/cmd-click still opens the page). */
  onSelect?: (id: string) => void;
}) {
  return (
    <Link
      href={href}
      className="group block"
      onMouseEnter={() => onHover?.(id)}
      onMouseLeave={() => onHover?.(null)}
      onClick={(e) => {
        if (!onSelect || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onSelect(id);
      }}
    >
      <div
        className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 ring-2 transition ${active ? "ring-brand" : "ring-transparent"}`}
      >
        <ListingImage path={photo} seed={id} className="transition duration-300 group-hover:scale-[1.04]" />
        {trust && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 shadow-sm">
            <TrustBadge trust={trust} />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900">{title}</p>
          {lines.map((l) => (
            <p key={l} className="truncate text-[13px] text-slate-500">{l}</p>
          ))}
        </div>
        <p className="shrink-0 text-right">
          <span className="font-bold text-slate-900">{price}</span>
          <span className="block text-xs text-slate-500">{priceUnit}</span>
        </p>
      </div>
    </Link>
  );
}
