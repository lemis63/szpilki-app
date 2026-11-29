import { useEffect, useState } from 'react';
import type { Pin3D } from '@/core/content/schemas';
import { currentPinId, remainingMs, type ExamAction, type ExamState } from '@/core/session';
import { pins } from '@/content/bundle';
import { PinScreen } from '@/features/pin/PinScreen';
import { useT } from '@/i18n/useT';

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

  const current = exam.index + 1;
  const total = exam.pinIds.length;
  const seconds = left !== null ? Math.ceil(left / 1000) : null;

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
      onClose={() => window.confirm(t('exam.quitConfirm')) && onQuit()}
      title={t('exam.progress', { current, total })}
      progress={current / total}
      progressLabel={`${Math.round((current / total) * 100)}%`}
      {...(seconds !== null
        ? { timer: { seconds, urgent: seconds <= 10, label: t('exam.secondsLeft', { seconds }) } }
        : {})}
    />
  );
}
