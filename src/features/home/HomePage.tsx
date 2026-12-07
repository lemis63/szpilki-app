import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { sectionMastery } from '@/core/drill';
import type { ExamRecord, PinProgress } from '@/core/progress';
import { eligiblePins } from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { ProDialog } from '@/features/pro/ProDialog';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Card, Page, ProgressBar } from '@/ui/Page';

export function HomePage() {
  const { t, lang } = useT();
  const [lastExams, setLastExams] = useState<Record<string, ExamRecord | undefined>>({});
  const [progress, setProgress] = useState<Map<string, PinProgress>>(new Map());
  const { isSectionUnlocked } = useEntitlements();
  const [proOpen, setProOpen] = useState(false);

  useEffect(() => {
    // Warstwa zapisu (Dexie) ładowana leniwie — Start zostaje lekki.
    import('@/storage')
      .then(async ({ progressRepo }) => {
        const [lists, list] = await Promise.all([
          Promise.all(sections.map((s) => progressRepo.listExams({ sectionId: s.id, limit: 1 }))),
          progressRepo.getProgress(),
        ]);
        setLastExams(Object.fromEntries(sections.map((s, i) => [s.id, lists[i]?.[0]])));
        setProgress(new Map(list.map((p) => [p.pinId, p])));
      })
      .catch(() => {});
  }, []);

  return (
    <Page title={t('home.title')}>
      {sections.map((section) => {
        const sectionPins = eligiblePins(pins, { sectionIds: [section.id], source: '3d' });
        const count = sectionPins.length;
        const { mastered } = sectionMastery(sectionPins, progress);
        const ratio = count ? mastered / count : 0;
        const last = lastExams[section.id];
        const locked = !isSectionUnlocked(section.id);
        return (
          <Card key={section.id} className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg leading-snug font-semibold">
                {locked && (
                  <Lock
                    size={16}
                    strokeWidth={1.75}
                    aria-label={t('pro.locked')}
                    className="shrink-0 text-text-muted"
                  />
                )}
                {section.names[lang]}
              </h2>
              <span className="shrink-0 pt-1 text-xs text-text-subtle">{t('home.pinCount', { count })}</span>
            </div>

            <div
              className="flex items-center gap-3"
              aria-label={t('home.mastery', { pct: Math.round(ratio * 100) })}
            >
              <ProgressBar value={ratio} className="flex-1" />
              <span className="w-10 text-right text-xs text-text-muted tabular-nums">
                {Math.round(ratio * 100)}%
              </span>
            </div>

            {last ? (
              <Link
                to={`/exam?result=${last.id}`}
                className="-my-1 flex items-center gap-2 py-1 text-xs text-text-muted"
              >
                <span
                  className={'size-1.5 rounded-full ' + (last.passed ? 'bg-success' : 'bg-danger')}
                  aria-hidden
                />
                {t('home.lastExam', {
                  pct: last.scorePct,
                  status: t(last.passed ? 'exam.summary.passed' : 'exam.summary.failed'),
                  date: new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(
                    last.finishedAt,
                  ),
                })}
              </Link>
            ) : (
              <p className="text-xs text-text-subtle">{t('home.noAttempts')}</p>
            )}

            {locked ? (
              <Button variant="secondary" onClick={() => setProOpen(true)}>
                <Lock size={16} strokeWidth={1.75} aria-hidden />
                {t('pro.unlock')}
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {count > 0 ? (
                  <Link to={`/exam?section=${section.id}`} className={buttonClass('primary')}>
                    {t('home.startExam')}
                  </Link>
                ) : (
                  <Button disabled>{t('home.startExam')}</Button>
                )}
                {count > 0 ? (
                  <Link to={`/drill?section=${section.id}`} className={buttonClass('secondary')}>
                    {t('home.startDrill')}
                  </Link>
                ) : (
                  <Button variant="secondary" disabled>
                    {t('home.startDrill')}
                  </Button>
                )}
              </div>
            )}
          </Card>
        );
      })}
      <ProDialog open={proOpen} onClose={() => setProOpen(false)} />
    </Page>
  );
}
