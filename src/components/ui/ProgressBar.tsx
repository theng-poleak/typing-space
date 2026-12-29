/** DESIGN.md: 8px, flat, --primary fill, leading end cut at the slash angle. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className="h-2 w-full bg-border"
    >
      <div
        className="h-full bg-primary transition-[width] duration-[var(--motion-base)] ease-[var(--ease-out)]"
        style={{
          width: `${pct}%`,
          // 8px tall × tan(28°) ≈ 4.25px of horizontal cut.
          clipPath: 'polygon(0 0, 100% 0, calc(100% - 4.25px) 100%, 0 100%)',
        }}
      />
    </div>
  );
}
