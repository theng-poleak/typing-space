import type { LucideIcon } from 'lucide-react';

/** A quiet one-line hint under the typing text. */
export function Notice({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <p className="flex items-center gap-2 text-16 text-muted">
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      {children}
    </p>
  );
}
