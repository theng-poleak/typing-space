import { useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../../i18n/useT';
import { bestSoFar, speedTicks } from '../../lib/bestLine';
import type { Lang } from '../../lib/lang';
import { roundStat } from '../../lib/scoring';
import type { TestRecord } from '../../store/progress';
import { useSettings } from '../../store/settings';

const HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 32, left: 40 };
const MIN_WIDTH = 280;

/** Width of the chart's box, so the text in the chart keeps its real size on phones. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(MIN_WIDTH, Math.round(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  return { ref, width };
}

interface BestChartProps {
  lang: Lang;
  /** Newest first, as stored. */
  tests: readonly TestRecord[];
}

/**
 * Speed of each test (dots) and the personal best so far (a line that never goes down).
 * Tests are spaced evenly, oldest on the left. The table of recent tests below is the
 * text version of the same numbers.
 */
export function BestChart({ lang, tests }: BestChartProps) {
  const t = useT();
  const uiLang = useSettings((s) => s.uiLang);
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);

  const runs = tests.filter((x) => x.lang === lang).reverse();
  if (runs.length < 2) {
    return (
      <p className="text-16 text-muted">
        {t(runs.length === 0 ? 'progress.chartNone' : 'progress.chartOne')}
      </p>
    );
  }

  const speeds = runs.map((r) => r.speed);
  const best = bestSoFar(speeds);
  const ticks = speedTicks(Math.max(...speeds));
  const top = ticks[ticks.length - 1] ?? 1;
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (runs.length === 1 ? 0 : (i / (runs.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const unit = (v: number) =>
    t(lang === 'km' ? 'lessonResult.kpm' : 'lessonResult.wpm', { n: roundStat(v) });
  const date = new Intl.DateTimeFormat(uiLang === 'km' ? 'km-KH' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  });

  // Step line: flat until a new best, then straight up.
  let path = `M${String(x(0))},${String(y(best[0] ?? 0))}`;
  for (let i = 1; i < best.length; i += 1) {
    path += ` H${String(x(i))} V${String(y(best[i] ?? 0))}`;
  }
  const lastBest = best[best.length - 1] ?? 0;
  const active = hover === null ? null : runs[hover];
  const tipLeft = hover === null ? 0 : Math.min(Math.max(x(hover), 90), width - 90);

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-20 font-semibold">{t('progress.chartTitle')}</figcaption>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-14 text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-6 rounded-key bg-primary" />
          {t('progress.chartBest')}
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full border-2 border-control bg-surface"
          />
          {t('progress.chartEach')}
        </li>
      </ul>
      <p className="text-14 text-muted">{t(lang === 'km' ? 'result.kpm' : 'result.wpm')}</p>
      <div ref={ref} className="relative w-full">
        <svg
          role="img"
          aria-label={t('progress.chartAlt', { n: runs.length, best: unit(lastBest) })}
          width={width}
          height={HEIGHT}
          className="block text-14"
          onPointerLeave={() => {
            setHover(null);
          }}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(v)}
                y2={y(v)}
                className="stroke-border"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={y(v)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted tabular-nums"
              >
                {v}
              </text>
            </g>
          ))}
          <text x={PAD.left} y={HEIGHT - 8} className="fill-muted">
            {date.format(runs[0]?.at ?? 0)}
          </text>
          <text x={width - PAD.right} y={HEIGHT - 8} textAnchor="end" className="fill-muted">
            {date.format(runs[runs.length - 1]?.at ?? 0)}
          </text>
          {hover !== null ? (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              className="stroke-control"
              strokeWidth={1}
            />
          ) : null}
          <path
            d={path}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {speeds.map((v, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r={i === hover ? 6 : 4}
              strokeWidth={2}
              className="fill-surface stroke-control"
            />
          ))}
          {speeds.map((_, i) => (
            <rect
              key={i}
              data-testid="chart-hit"
              x={x(i) - plotW / (runs.length - 1) / 2}
              y={PAD.top}
              width={plotW / (runs.length - 1)}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => {
                setHover(i);
              }}
            />
          ))}
        </svg>
        {active && hover !== null ? (
          <div
            role="status"
            style={{ left: tipLeft }}
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-card border border-border bg-bg px-3 py-2 text-14 whitespace-nowrap"
          >
            <p className="text-muted">{date.format(active.at)}</p>
            <p className="tabular-nums">
              {t('progress.chartEach')}: <strong>{unit(active.speed)}</strong>
            </p>
            <p className="tabular-nums">
              {t('progress.chartBest')}: <strong>{unit(best[hover] ?? 0)}</strong>
            </p>
          </div>
        ) : null}
      </div>
    </figure>
  );
}
