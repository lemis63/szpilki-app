import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { ExamRecord } from '@/core/progress';
import { eligiblePins } from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Card, Page } from '@/ui/Page';

export function HomePage() {
  const { t, lang } = useT();
  const [lastExams, setLastExams] = useState<Record<string, ExamRecord | undefined>>({});

  useEffect(() => {
    // Warstwa zapisu (Dexie) ładowana leniwie — Start zostaje lekki.
    import('@/storage')
      .then(({ progressRepo }) =>
        Promise.all(sections.map((s) => progressRepo.listExams({ sectionId: s.id, limit: 1 }))),
      )
      .then((lists) => setLastExams(Object.fromEntries(sections.map((s, i) => [s.id, lists[i]?.[0]]))))
      .catch(() => {});
  }, []);

  return (
    <Page title={t('home.section.title')}>
      <p className="text-text-muted">{t('app.tagline')}</p>

      {sections.map((section) => {
        const count = eligiblePins(pins, { sectionIds: [section.id], source: '3d' }).length;
        const last = lastExams[section.id];
        return (
          <Card key={section.id} className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">{section.names[lang]}</h2>
              <span className="text-xs text-text-muted">{t('home.pinCount', { count })}</span>
            </div>
            {last && (
              <Link to={`/exam?result=${last.id}`} className="text-sm text-accent">
                {t('home.lastExam', {
                  pct: last.scorePct,
                  status: t(last.passed ? 'exam.summary.passed' : 'exam.summary.failed'),
                  date: new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(
                    last.finishedAt,
                  ),
                })}
              </Link>
            )}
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
          </Card>
        );
      })}
    </Page>
  );
}
