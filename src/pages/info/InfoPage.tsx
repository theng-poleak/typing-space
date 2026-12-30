import { useT } from '../../i18n/useT';
import type { TKey } from '../../i18n/translate';

export interface InfoSection {
  title: TKey;
  paragraphs: readonly TKey[];
}

interface InfoPageProps {
  title: TKey;
  intro: TKey;
  sections: readonly InfoSection[];
  /** Small print at the end ("Last updated …"). */
  footnote?: TKey;
}

/** A plain reading page: heading, short intro, sections of short paragraphs. */
export function InfoPage({ title, intro, sections, footnote }: InfoPageProps) {
  const t = useT();
  return (
    <article className="flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t(title)}</h1>
        <p className="text-20 text-muted">{t(intro)}</p>
      </header>
      {sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-3">
          <h2 className="text-28 font-semibold">{t(s.title)}</h2>
          {s.paragraphs.map((p) => (
            <p key={p} className="text-16 leading-relaxed">
              {t(p)}
            </p>
          ))}
        </section>
      ))}
      {footnote && <p className="border-t border-border pt-6 text-14 text-muted">{t(footnote)}</p>}
    </article>
  );
}
