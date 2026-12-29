import { Link } from 'react-router';
import { Trophy } from 'lucide-react';

interface GameTileProps {
  to: string;
  name: string;
  description: string;
  best: string;
}

/** DESIGN.md game tile: surface, Anton name, one line, best score; slash edge on hover/focus. */
export function GameTile({ to, name, description, best }: GameTileProps) {
  return (
    <Link
      to={to}
      className="group relative flex w-full flex-col gap-2 overflow-hidden rounded-card bg-surface p-6 pl-10"
    >
      <span
        aria-hidden="true"
        className="slash absolute inset-y-0 -left-6 w-8 -translate-x-full bg-primary transition-transform duration-[var(--motion-base)] ease-[var(--ease-out)] group-hover:translate-x-0 group-focus-visible:translate-x-0"
      />
      <span className="display text-28">{name}</span>
      <span className="text-16 text-muted">{description}</span>
      <span className="flex items-center gap-2 text-14 text-muted">
        <Trophy aria-hidden="true" className="size-4" />
        {best}
      </span>
    </Link>
  );
}
