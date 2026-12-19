import { BookOpen, Gamepad2, Gauge, TrendingUp, type LucideIcon } from 'lucide-react';
import type { TKey } from '../i18n/translate';

export interface NavItem {
  to: string;
  label: TKey;
  desc: TKey;
  icon: LucideIcon;
  /** Tailwind classes for the big Home button. */
  tone: string;
}

/** The four main destinations, shared by the TopBar and the Home page. */
export const MAIN_NAV: readonly NavItem[] = [
  {
    to: '/learn',
    label: 'nav.learn',
    desc: 'home.learn.desc',
    icon: BookOpen,
    tone: 'bg-sea-100 text-sea-700',
  },
  {
    to: '/play',
    label: 'nav.play',
    desc: 'home.play.desc',
    icon: Gamepad2,
    tone: 'bg-sun-100 text-sun-700',
  },
  {
    to: '/test',
    label: 'nav.test',
    desc: 'home.test.desc',
    icon: Gauge,
    tone: 'bg-sky-100 text-sky-700',
  },
  {
    to: '/progress',
    label: 'nav.progress',
    desc: 'home.progress.desc',
    icon: TrendingUp,
    tone: 'bg-berry-100 text-berry-600',
  },
];
