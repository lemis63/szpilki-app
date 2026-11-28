import { useEffect, useState } from 'react';
import type { Pin3D } from '@/core/content/schemas';
import { currentPinId, remainingMs, type ExamAction, type ExamState } from '@/core/session';
import { pins } from '@/content/bundle';
import { PinScreen } from '@/features/pin/PinScreen';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';

const pinById = new Map(pins.map((p) => [p.id, p]));

export function ExamSession({
  exam,
  dispatch,
  onQuit,
}: {
  exam: ExamState;
  dispatch: (action: ExamAction) => void;
  onQuit: () => void;
}) {
  const { t } = useT();
  const pinId = currentPinId(exam);
  const pin = pinId ? pinById.get(pinId) : undefined;

  // Odliczanie: po upływie czasu odpowiedź odsłania się sama.
  // Interwał tylko przesuwa „teraz”; pozostały czas liczy silnik sesji przy renderze.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (exam.phase !== 'question' || exam.config.secondsPerPin === null) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (remainingMs(exam, t) === 0) dispatch({ type: 'reveal', now: t, byTimeout: true });
    }, 250);
    return () => window.clearInterval(id);
  }, [exam, dispatch]);
  // Przy nowej szpilce `now` bywa sprzed jej startu — wtedy liczymy od pełnego limitu.
  const left = remainingMs(exam, Math.max(now, exam.questionStartedAt));

  if (pin?.kind !== '3d') return null;

  const limitMs = (exam.config.secondsPerPin ?? 0) * 1000;
  const fraction = left !== null && limitMs ? left / limitMs : null;
  const urgent = left !== null && left <= 10_000;

  return (
    <PinScreen
      pin={pin as Pin3D}
      answerLangs={exam.config.answerLangs}
      revealed={exam.phase === 'revealed'}
      revealedNote={
        exam.revealedByTimeout && <p className="text-sm font-semibold text-danger">{t('exam.timeUp')}</p>
      }
      onReveal={() => dispatch({ type: 'reveal', now: Date.now() })}
      onGrade={(grade) => dispatch({ type: 'grade', grade, now: Date.now() })}
      header={
        <>
          <span className="font-semibold">
            {t('exam.progress', { current: exam.index + 1, total: exam.pinIds.length })}
          </span>
          <div className="flex items-center gap-3">
            {left !== null && (
              <span
                className={
                  'text-sm tabular-nums ' + (urgent ? 'font-semibold text-danger' : 'text-text-muted')
                }
                aria-label={t('exam.secondsLeft', { seconds: Math.ceil(left / 1000) })}
              >
                {Math.ceil(left / 1000)} s
              </span>
            )}
            <Button
              variant="ghost"
              className="text-sm"
              onClick={() => window.confirm(t('exam.quitConfirm')) && onQuit()}
            >
              {t('exam.quit')}
            </Button>
          </div>
        </>
      }
      headerBottom={
        fraction !== null && (
          <div className="h-1 w-full bg-surface-muted">
            <div
              className={'h-full transition-all duration-200 ' + (urgent ? 'bg-danger' : 'bg-accent')}
              style={{ width: `${Math.round(fraction * 1000) / 10}%` }}
            />
          </div>
        )
      }
    />
  );
}
