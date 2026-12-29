import { useId } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  /** Language of the label, e.g. "km" for ខ្មែរ. */
  lang?: string;
}

interface SegmentedProps<T extends string> {
  label: string;
  icon?: LucideIcon;
  /** Extra explanation for screen readers. */
  hint?: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (value: T) => void;
  /** Hide the visible label (it stays available to screen readers). */
  compact?: boolean;
}

/** A small group of toggle buttons; the chosen one is filled with --primary. */
export function Segmented<T extends string>({
  label,
  icon: Icon,
  hint,
  value,
  options,
  onChange,
  compact = false,
}: SegmentedProps<T>) {
  const labelId = useId();
  const hintId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={hint ? hintId : undefined}
      className="flex items-center gap-2"
    >
      <span
        id={labelId}
        className={`flex items-center gap-1 text-14 font-semibold text-muted ${compact ? 'sr-only' : ''}`}
      >
        {Icon && <Icon aria-hidden="true" className="size-5" />}
        {label}
      </span>
      {compact && Icon && <Icon aria-hidden="true" className="size-5 text-muted" />}
      {hint && (
        <span id={hintId} className="sr-only">
          {hint}
        </span>
      )}
      <div className="flex rounded-btn border border-control p-1">
        {options.map((option) => {
          const selected = option.value === value;
          const OptionIcon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              lang={option.lang}
              aria-pressed={selected}
              onClick={() => {
                onChange(option.value);
              }}
              className={`flex min-h-10 min-w-11 items-center justify-center gap-1 rounded-key px-3 text-16 font-semibold transition-colors duration-[var(--motion-fast)] ${
                selected ? 'bg-primary text-on-primary' : 'text-text hover:bg-border'
              }`}
            >
              {OptionIcon && <OptionIcon aria-hidden="true" className="size-4" />}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
