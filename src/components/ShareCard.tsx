import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useT } from '../i18n/useT';
import { CARD_HEIGHT, CARD_WIDTH, paintCard, readCardColors } from '../lib/shareCard';
import { levelInfo } from '../lib/xp';
import { useProgress } from '../store/progress';
import { Button } from './ui/Button';

interface ShareCardProps {
  /** The big number, as shown ("42"). */
  score: string;
  /** What it counts ("WPM"). */
  label: string;
}

/** A result card image (score, level, typingspace.io) the player can save and share. */
export function ShareCard({ score, label }: ShareCardProps) {
  const t = useT();
  const level = levelInfo(useProgress((p) => p.xp)).level;
  const levelText = t('xp.level', { n: level });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let live = true;
    const draw = () => {
      if (!live) return;
      paintCard(ctx, readCardColors(canvas), { score, label, level: levelText });
      setDrawn(true);
    };
    // Draw at once, and again when the fonts are ready.
    draw();
    void document.fonts.ready.then(draw);
    return () => {
      live = false;
    };
  }, [score, label, levelText]);

  const save = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'typingspace-result.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <section className="flex flex-col gap-3" aria-labelledby="share-card-title">
      <h3 id="share-card-title" className="text-20 font-semibold">
        {t('share.title')}
      </h3>
      <canvas
        ref={canvasRef}
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        role="img"
        aria-label={t('share.alt', { score, label, level: levelText })}
        className={`w-full max-w-md rounded-card border border-border ${drawn ? '' : 'hidden'}`}
      />
      <p className="text-14 text-muted">{t('share.note')}</p>
      <div>
        <Button icon={Download} onClick={save} disabled={!drawn}>
          {t('share.save')}
        </Button>
      </div>
    </section>
  );
}
