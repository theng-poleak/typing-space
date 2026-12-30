import { BookOpen, Gamepad2, Gauge, Swords, TrendingUp, type LucideIcon } from 'lucide-react';
import type { TKey } from '../i18n/translate';

export interface NavItem {
  to: string;
  label: TKey;
  icon: LucideIcon;
}

/** The main destinations in the top bar. */
export const MAIN_NAV: readonly NavItem[] = [
  { to: '/learn', label: 'nav.learn', icon: BookOpen },
  { to: '/play', label: 'nav.play', icon: Gamepad2 },
  { to: '/superzero', label: 'nav.superZero', icon: Swords },
  { to: '/test', label: 'nav.test', icon: Gauge },
  { to: '/progress', label: 'nav.progress', icon: TrendingUp },
];
