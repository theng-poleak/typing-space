/** One garden spot: soil, and a flat flower once it has grown (tokens only, no images). */
export function Flower({ grown }: { grown: boolean }) {
  return (
    <svg viewBox="0 0 48 72" aria-hidden className="h-16 w-11 md:h-24 md:w-16">
      <ellipse cx="24" cy="66" rx="18" ry="5" fill="var(--border)" />
      {grown && (
        <g className="grow-in">
          <rect x="22.5" y="30" width="3" height="36" fill="var(--primary)" />
          <path d="M24 52 C 14 50, 10 44, 12 40 C 18 42, 22 46, 24 52 Z" fill="var(--primary)" />
          <circle cx="24" cy="14" r="8" fill="var(--reward)" />
          <circle cx="13" cy="22" r="8" fill="var(--reward)" />
          <circle cx="35" cy="22" r="8" fill="var(--reward)" />
          <circle cx="17" cy="33" r="8" fill="var(--reward)" />
          <circle cx="31" cy="33" r="8" fill="var(--reward)" />
          <circle cx="24" cy="24" r="6" fill="var(--bg)" />
        </g>
      )}
    </svg>
  );
}
