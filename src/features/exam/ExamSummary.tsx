import { useState } from 'react';
import { Link } from 'react-router';
import type { Structure } from '@/core/content/schemas';
import { scoreExam, type ExamState } from '@/core/session';
import { getStructure, pins } from '@/content/bundle';
import { NameEditDialog } from '@/features/names/NameEditDialog';
import { useNames } from '@/features/names/useNames';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Card } from '@/ui/Page';

const pinById = new Map(pins.map((p) => [p.id, p]));

export function ExamSummary({
  exam,
  onRetryWrong,
  onNewExam,
}: {
  exam: ExamState;
  onRetryWrong: () => void;
  onNewExam: () => void;
}) {
  const { t, lang } = useT();
  const score = scoreExam(exam);
  const firstLang = exam.config.answerLangs[0] ?? 'pl';
  const { resolve } = useNames();
  const [editing, setEditing] = useState<Structure | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col items-center gap-2 py-6 text-center">
        <p className="text-sm text-text-muted">{t('exam.summary.title')}</p>
        <p className="text-5xl font-semibold tabular-nums">{score.pct.toLocaleString(lang)}%</p>
        <p
          className={
            'rounded-full px-3 py-1 text-sm font-semibold ' +
            (score.passed ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')
          }
        >
          {t(score.passed ? 'exam.summary.passed' : 'exam.summary.failed')}
        </p>
        <p className="text-sm text-text-muted">
          {t('exam.summary.score', { known: score.known, total: score.total })} ·{' '}
          {t('exam.summary.threshold', { pct: exam.config.passThresholdPct })}
        </p>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('exam.summary.wrong')}</h2>
        {score.wrongPinIds.length === 0 ? (
          <p className="text-sm text-text-muted">{t('exam.summary.allKnown')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {score.wrongPinIds.map((id) => {
              const pin = pinById.get(id);
              const s = pin ? getStructure(pin.structureId) : undefined;
              if (!s) return null;
              return (
                <li
                  key={id}
                  className="flex items-start justify-between gap-2 border-b border-border pb-2 last:border-0"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{resolve(s, firstLang).text}</span>
                    <span className="text-sm text-text-muted">
                      {exam.config.answerLangs
                        .slice(1)
                        .map((l) => resolve(s, l).text)
                        .join(' · ')}
                      {exam.results[id]?.timedOut ? ` · ${t('exam.summary.timedOut')}` : ''}
                    </span>
                  </div>
                  <Button variant="ghost" className="shrink-0 text-sm" onClick={() => setEditing(s)}>
                    {t('names.edit')}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="flex flex-col gap-2">
        {score.wrongPinIds.length > 0 && (
          <Button onClick={onRetryWrong}>{t('exam.summary.retryWrong')}</Button>
        )}
        <Button variant="secondary" onClick={onNewExam}>
          {t('exam.summary.newExam')}
        </Button>
        <Link to="/" className={buttonClass('ghost')}>
          {t('exam.summary.home')}
        </Link>
      </div>
      <NameEditDialog structure={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
