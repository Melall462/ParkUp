// PullUp brand mark: a house with a "P" (parking at someone's home).
// Standalone files live in /public/brand (icon, full logo, single-colour icon).

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#0F766E" />
      <path
        d="M32 11 L53 28 V49 a4 4 0 0 1 -4 4 H15 a4 4 0 0 1 -4 -4 V28 Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        fillRule="evenodd"
        fill="#0F766E"
        d="M25 29 h9 a7.5 7.5 0 0 1 0 15 h-3.2 v6 h-5.8 Z M30.8 34 h3 a2.5 2.5 0 0 1 0 5 h-3 Z"
      />
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={size} />
      <span className="hidden text-xl font-bold tracking-tight text-slate-900 sm:inline">
        Pull<span className="text-brand">Up</span>
      </span>
    </span>
  );
}
