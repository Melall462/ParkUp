import { useId } from "react";
import { photoUrl } from "@/lib/format";

// Illustrated stand-in for listings without photos: a house, its driveway and a parked car.
// Colours come from the listing id, so each listing keeps the same picture.

const SKIES = [
  { top: "#BFE3F7", bottom: "#EEF8FD", sun: "#FFF4C2", lit: false },
  { top: "#F9C99B", bottom: "#FDEEDB", sun: "#FFE3A3", lit: false },
  { top: "#8FA9DE", bottom: "#F4C6B6", sun: "#FFE9C7", lit: true },
  { top: "#A8D8EA", bottom: "#E8F6EF", sun: "#FFFBE0", lit: false },
];
const HOUSES = ["#F7F3EA", "#DCE8F2", "#DCE6D3", "#F2E2C2", "#46525C", "#F1D9D0"];
const ROOFS = ["#5B6770", "#8C3B2E", "#2F3B45", "#6E7F5C", "#3D5A73"];
const CARS = ["#E4572E", "#1A73E8", "#F2C14E", "#2E2E2E", "#FFFFFF", "#6C8EAD", "#B23A48", "#0F766E"];
const DOORS = ["#0F766E", "#B23A48", "#2F3B45", "#E4A72E", "#3D5A73"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Final avalanche so ids that differ by one character still get different colours.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

export function DrivewayArt({ seed, className = "", wide = false }: { seed: string; className?: string; wide?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const h = hash(seed);
  const pick = <T,>(list: T[], shift: number) => list[(h >>> shift) % list.length];
  const sky = pick(SKIES, 0);
  const house = pick(HOUSES, 3);
  const roof = pick(ROOFS, 7);
  const car = pick(CARS, 11);
  const door = pick(DOORS, 15);
  const flip = (h >>> 19) % 2 === 1;
  const darkHouse = house === "#46525C";
  const trim = darkHouse ? "#E8ECEF" : "#FFFFFF";
  const glass = sky.lit ? "#FFD98A" : "#9CC3DC";

  return (
    <svg
      viewBox={wide ? "-180 0 760 300" : "0 0 400 300"}
      preserveAspectRatio={wide ? "xMidYMax slice" : "xMidYMid slice"} className={className} role="img" aria-label="Illustration of a driveway">
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="1" stopColor={sky.bottom} />
        </linearGradient>
        <linearGradient id={`drive${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C9C6BF" />
          <stop offset="1" stopColor="#E4E1DA" />
        </linearGradient>
        <pattern id={`fence${uid}`} width="11" height="22" patternUnits="userSpaceOnUse">
          <path d="M2 22V4l2.5-3L7 4v18z" fill="#FFFFFF" />
        </pattern>
      </defs>

      <g transform={flip ? "translate(400 0) scale(-1 1)" : undefined}>
        <rect x="-400" width="1200" height="300" fill={`url(#sky${uid})`} />
        <circle cx="70" cy="62" r="26" fill={sky.sun} opacity="0.9" />
        {/* clouds */}
        <g fill="#FFFFFF" opacity="0.75">
          <ellipse cx="300" cy="48" rx="34" ry="10" />
          <ellipse cx="322" cy="40" rx="20" ry="10" />
          <ellipse cx="150" cy="34" rx="24" ry="7" />
        </g>
        {/* hills */}
        <path d="M-400 185 C-300 160 -200 175 -100 165 S-20 175 0 190 C70 150 130 165 190 180 S320 150 400 172 C480 160 560 185 640 170 S760 165 800 175 V240 H-400Z" fill="#B9D8A8" />
        <path d="M-400 200 C-280 190 -160 205 -60 195 S-10 200 0 205 C90 185 170 200 260 195 S360 185 400 195 C500 190 600 205 700 196 S780 195 800 198 V240 H-400Z" fill="#9CC98A" />

        {/* house */}
        <rect x="178" y="128" width="168" height="92" fill={house} />
        <rect x="178" y="128" width="168" height="92" fill="none" stroke="#000" strokeOpacity="0.06" />
        <path d="M166 132 L262 74 L358 132 Z" fill={roof} />
        <path d="M166 132 L262 74 L358 132" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
        <circle cx="262" cy="108" r="8" fill={trim} />
        <circle cx="262" cy="108" r="5" fill={glass} />
        {/* windows */}
        {[196, 300].map((x) => (
          <g key={x}>
            <rect x={x} y="150" width="30" height="38" rx="2" fill={trim} />
            <rect x={x + 4} y="154" width="22" height="30" fill={glass} />
            <path d={`M${x + 15} 154v30M${x + 4} 169h22`} stroke={trim} strokeWidth="2.5" />
          </g>
        ))}
        {/* door and step */}
        <rect x="248" y="160" width="28" height="60" rx="2" fill={door} />
        <circle cx="270" cy="192" r="2" fill="#F5D27A" />
        <rect x="242" y="218" width="40" height="5" fill="#D8D3C8" />

        {/* lawn */}
        <rect x="-400" y="220" width="1200" height="80" fill="#8DC07A" />
        {/* driveway */}
        <path d="M150 220 H196 L250 300 H40 Z" fill={`url(#drive${uid})`} />
        <path d="M173 220 L145 300" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="8 10" />
        {/* fence either side of the driveway */}
        <rect x="-400" y="212" width="548" height="22" fill={`url(#fence${uid})`} />
        <rect x="-400" y="220" width="548" height="3" fill="#FFFFFF" />
        <rect x="200" y="212" width="600" height="22" fill={`url(#fence${uid})`} />
        <rect x="200" y="220" width="600" height="3" fill="#FFFFFF" />
        {/* neighbouring hedge and tree, only seen in the wide crop */}
        <rect x="-170" y="190" width="120" height="30" rx="14" fill="#6DAE62" />
        <rect x="-38" y="168" width="8" height="54" fill="#7A5A3A" />
        <circle cx="-34" cy="156" r="28" fill="#5FA463" />
        <circle cx="-52" cy="170" r="17" fill="#6DB46F" />
        <rect x="440" y="192" width="130" height="28" rx="14" fill="#6DAE62" />

        {/* tree */}
        <rect x="364" y="170" width="8" height="52" fill="#7A5A3A" />
        <circle cx="368" cy="160" r="26" fill="#5FA463" />
        <circle cx="352" cy="172" r="16" fill="#6DB46F" />
        <circle cx="384" cy="174" r="15" fill="#559A58" />

        {/* car, front view */}
        <g transform="translate(140 238)">
          <ellipse cx="0" cy="42" rx="52" ry="7" fill="#000" opacity="0.15" />
          <rect x="-46" y="28" width="14" height="14" rx="3" fill="#24292E" />
          <rect x="32" y="28" width="14" height="14" rx="3" fill="#24292E" />
          <path d="M-34 6 L-24 -14 Q-22 -18 -17 -18 H17 Q22 -18 24 -14 L34 6 Z" fill={car} />
          <path d="M-27 4 L-19 -12 H19 L27 4 Z" fill="#BFD9E8" />
          <path d="M-19 -12 L-23 -4 M8 -12 L-2 4" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />
          <rect x="-48" y="2" width="96" height="32" rx="9" fill={car} />
          <rect x="-48" y="2" width="96" height="32" rx="9" fill="none" stroke="#000" strokeOpacity="0.12" />
          <circle cx="-34" cy="16" r="6" fill="#FFF6D5" stroke="#000" strokeOpacity="0.15" />
          <circle cx="34" cy="16" r="6" fill="#FFF6D5" stroke="#000" strokeOpacity="0.15" />
          <rect x="-18" y="12" width="36" height="10" rx="3" fill="#000" opacity="0.25" />
          <rect x="-12" y="26" width="24" height="6" rx="1" fill="#FFFFFF" />
        </g>
      </g>
    </svg>
  );
}

/** A listing photo, or the illustration when there is none. Fills its container. */
export function ListingImage({ path, seed, className = "" }: { path: string | null | undefined; seed: string; className?: string }) {
  const url = photoUrl(path);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={`h-full w-full object-cover ${className}`} />;
  }
  return <DrivewayArt seed={seed} className={`h-full w-full ${className}`} />;
}
