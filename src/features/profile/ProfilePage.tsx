/**
 * Profil (Postępy): opanowane szpilki, średnia egzaminów, postęp wg działów, trudne struktury.
 * Ustawienia — koło zębate w prawym górnym rogu.
 */
import { Settings } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { sectionMastery } from '@/core/drill';
import type { ExamRecord, PinProgress } from '@/core/progress';
import { DEFAULT_PASS_PCT, eligiblePins } from '@/core/session';
import { examAverage, hardPins, hardStructures } from '@/core/stats';
import { getStructure, pins, sections } from '@/content/bundle';
import { useNames } from '@/features/names/useNames';
import { useT } from '@/i18n/useT';
import { buttonClass } from '@/ui/buttonClass';
import { Card, Page, ProgressBar } from '@/ui/Page';

const HARD_LIMIT = 5;
const pins3d = eligiblePins(pins, { sectionIds: sections.map((s) => s.id), source: '3d' });

export function ProfilePage() {
  const { t, lang } = useT();
  const { resolve } = useNames();
  const [progress, setProgress] = useState<Map<string, PinProgress>>(new Map());
  const [exams, setExams] = useState<ExamRecord[]>([]);

  useEffect(() => {
    import('@/storage')
      .then(({ progressRepo }) => Promise.all([progressRepo.getProgress(), progressRepo.listExams()]))
      .then(([list, records]) => {
        setProgress(new Map(list.map((p) => [p.pinId, p])));
        setExams(records);
      })
      .catch(() => {}); // brak IndexedDB — profil pokazuje zera
  }, []);

  const total = sectionMastery(pins3d, progress);
  const avg = examAverage(exams);
  const hard = useMemo(() => hardStructures(pins3d, progress).slice(0, HARD_LIMIT), [progress]);
  const hardCount = useMemo(() => hardPins(pins3d, progress).length, [progress]);
  const nameLang = lang === 'pl' ? 'pl' : 'en';

  return (
    <Page
      title={t('profile.title')}
      action={
        <Link
          to="/settings"
          aria-label={t('settings.title')}
          className="btn-frost flex size-touch items-center justify-center rounded-full"
        >
          <Settings size={20} strokeWidth={1.75} aria-hidden />
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-2">
          <span className="text-sm text-text-muted">{t('profile.mastered')}</span>
          <p className="text-3xl font-bold tabular-nums">
            {total.mastered}
            <span className="text-lg font-medium text-text-subtle"> / {total.total}</span>
          </p>
          <ProgressBar value={total.total ? total.mastered / total.total : 0} />
        </Card>
        <Card className="flex flex-col gap-2">
          <span className="text-sm text-text-muted">{t('profile.examAvg')}</span>
          <p
            className={
              'text-3xl font-bold tabular-nums ' +
              (avg ? (avg.avgPct >= DEFAULT_PASS_PCT ? 'text-success' : 'text-danger') : 'text-text-subtle')
            }
          >
            {avg ? `${avg.avgPct}%` : '—'}
          </p>
          <span className="text-xs text-text-subtle">
            {t('profile.examCount', { count: avg?.count ?? 0 })} ·{' '}
            {t('profile.threshold', { pct: DEFAULT_PASS_PCT })}
          </span>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="font-semibold">{t('profile.bySection')}</h2>
        {sections.map((s) => {
          const m = sectionMastery(
            pins3d.filter((p) => p.sectionId === s.id),
            progress,
          );
          const ratio = m.total ? m.mastered / m.total : 0;
          return (
            <div key={s.id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-text-muted">{s.names[lang]}</span>
                <span className="font-semibold tabular-nums">{Math.round(ratio * 100)}%</span>
              </div>
              <ProgressBar value={ratio} />
            </div>
          );
        })}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('profile.hard')}</h2>
        {hard.length === 0 ? (
          <p className="text-sm text-text-muted">{t('profile.hardEmpty')}</p>
        ) : (
          <ul className="flex flex-col">
            {hard.map(({ structureId, errors }) => {
              const s = getStructure(structureId);
              if (!s) return null;
              return (
                <li
                  key={structureId}
                  className="flex min-h-touch items-center justify-between gap-3 border-b border-border last:border-0"
                >
                  <span className="truncate text-sm font-medium">{resolve(s, nameLang).text}</span>
                  <span className="shrink-0 rounded-sm bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
                    {t('profile.errors', { count: errors })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {hardCount > 0 && (
          <Link to="/drill?mode=hard" className={buttonClass('secondary', 'w-full')}>
            {t('profile.repeatHard', { count: hardCount })}
          </Link>
        )}
      </Card>
    </Page>
  );
}
