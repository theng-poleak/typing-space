import { useT } from '../i18n/useT';
import { ADS_ENABLED, adSlotMode } from '../config/ads';

export type AdPlace = 'home' | 'games' | 'result';

/**
 * AD SLOT — empty. There are no ads in this build (src/config/ads.ts).
 *
 * Allowed only on Home, Games and Result, below the content and away from buttons.
 * NEVER in a lesson or a game. So that it never annoys anyone, the slot:
 * - takes a fixed size (no page jump when something loads), at most 728 × 90;
 * - is labelled "Advertisement", sits in the normal page flow (never sticky, floating or
 *   a pop-up), has no motion or sound, and never covers or pushes a button;
 * - is 48px or more below the last button on the page.
 * Nothing third-party may load here without the owner's approval; re-read CLAUDE.md first.
 */
export function AdSlot({ place }: { place: AdPlace }) {
  const t = useT();
  const mode = adSlotMode(ADS_ENABLED, import.meta.env.DEV);
  if (mode === 'hidden') return <div data-ad-slot={place} aria-hidden="true" hidden />;
  return (
    <aside
      aria-label={t('ad.label')}
      data-ad-slot={place}
      data-mode={mode}
      className="mx-auto mt-12 flex w-full max-w-[728px] flex-col gap-1"
    >
      <p className="text-14 text-muted">{t('ad.label')}</p>
      <div
        className={`flex h-[100px] items-center justify-center rounded-card px-4 text-center text-14 text-muted md:h-[90px] ${
          mode === 'outline' ? 'border-2 border-dashed border-border' : 'bg-surface'
        }`}
      >
        {mode === 'outline' ? t('ad.devNote') : null}
      </div>
    </aside>
  );
}
