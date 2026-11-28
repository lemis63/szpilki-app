import { useMemo, useState } from 'react';
import type { AnswerLang, Section } from '@/core/content/schemas';
import { eligiblePins, type ExamConfig } from '@/core/session';
import { pins } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { ChoiceChips } from '@/ui/ChoiceChips';
import { Card } from '@/ui/Page';

const COUNTS = [5, 10, 20, 30] as const;
const TIMERS = [30, 45, 60, 90, null] as const;
const LANGS: readonly AnswerLang[] = ['pl', 'la', 'en'];
/** Domyślny próg zaliczenia (będzie w Ustawieniach — M9). */
export const DEFAULT_PASS_PCT = 60;

export function ExamSetup({ section, onStart }: { section: Section; onStart: (config: ExamConfig) => void }) {
  const { t, lang } = useT();
  const available = useMemo(
    () => eligiblePins(pins, { sectionIds: [section.id], source: '3d' }).length,
    [section.id],
  );

  const [count, setCount] = useState<number>(Math.min(10, available));
  const [langs, setLangs] = useState<AnswerLang[]>(lang === 'pl' ? ['pl', 'la'] : ['en', 'la']);
  const [seconds, setSeconds] = useState<number | null>(60);

  if (!available) {
    return (
      <Card>
        <p className="text-text-muted">{t('exam.setup.noPins')}</p>
      </Card>
    );
  }

  const countChoices = [
    ...COUNTS.filter((c) => c < available).map((c) => ({ value: c, label: String(c) })),
    { value: available, label: t('exam.setup.countAll', { count: available }) },
  ];

  const toggleLang = (l: AnswerLang) =>
    setLangs((cur) => {
      const next = cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l];
      return next.length ? LANGS.filter((x) => next.includes(x)) : cur; // co najmniej jeden język
    });

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{section.names[lang]}</h2>
          <span className="text-sm text-text-muted">{t('home.pinCount', { count: available })}</span>
        </div>

        <ChoiceChips
          legend={t('exam.setup.count')}
          choices={countChoices}
          selected={[Math.min(count, available)]}
          onToggle={setCount}
        />
        <ChoiceChips
          legend={t('exam.setup.langs')}
          choices={LANGS.map((l) => ({ value: l, label: t(`answerLang.${l}`) }))}
          selected={langs}
          onToggle={toggleLang}
        />
        <ChoiceChips
          legend={t('exam.setup.timer')}
          choices={TIMERS.map((s) => ({
            value: s,
            label: s === null ? t('exam.setup.noLimit') : t('exam.setup.seconds', { seconds: s }),
          }))}
          selected={[seconds]}
          onToggle={setSeconds}
        />
        <p className="text-sm text-text-muted">{t('exam.setup.threshold', { pct: DEFAULT_PASS_PCT })}</p>
      </Card>

      <Button
        className="w-full"
        onClick={() =>
          onStart({
            sectionIds: [section.id],
            source: '3d',
            count: Math.min(count, available),
            answerLangs: langs,
            secondsPerPin: seconds,
            passThresholdPct: DEFAULT_PASS_PCT,
          })
        }
      >
        {t('exam.setup.start')}
      </Button>
    </div>
  );
}
