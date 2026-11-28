import { useEffect, useMemo, useRef, useState } from 'react';
import type { Pin3D } from '@/core/content/schemas';
import { currentPinId, remainingMs, type ExamAction, type ExamState } from '@/core/session';
import { getModel, getStructure, pins } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { ModelViewer, type ModelViewerLabels, type ViewerApi } from '@/three/ModelViewer';
import { PinMarker } from '@/three/PinMarker';
import { Button } from '@/ui/Button';
import { ReportButton } from '@/features/feedback/ReportButton';
import { NameEditDialog } from '@/features/names/NameEditDialog';
import { AnswerNames } from './AnswerNames';

const pinById = new Map(pins.map((p) => [p.id, p]));
const noop = () => {};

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
  const api = useRef<ViewerApi>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [editingName, setEditingName] = useState(false);

  const pinId = currentPinId(exam);
  const pin = pinId ? pinById.get(pinId) : undefined;
  const pin3d = pin?.kind === '3d' ? (pin as Pin3D) : undefined;
  const model = pin3d ? getModel(pin3d.modelId) : undefined;
  const structure = pin ? getStructure(pin.structureId) : undefined;

  // Przelot kamery do ujęcia każdej kolejnej szpilki (pierwszą ustawia homeView przy ładowaniu).
  const firstPin = useRef(true);
  useEffect(() => {
    if (!pin3d) return;
    if (firstPin.current) firstPin.current = false;
    else api.current?.flyTo(pin3d.camera);
  }, [pin3d]);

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

  const labels = useMemo<ModelViewerLabels>(
    () => ({
      loading: (percent) => t('viewer.loading', { percent }),
      contextLost: t('viewer.contextLost'),
      reload: t('viewer.reload'),
    }),
    [t],
  );

  if (!pin3d || !model || !structure) return null;

  const limitMs = (exam.config.secondsPerPin ?? 0) * 1000;
  const fraction = left !== null && limitMs ? left / limitMs : null;
  const urgent = left !== null && left <= 10_000;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-safe sticky top-0 z-10 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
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
        </div>
        {fraction !== null && (
          <div className="h-1 w-full bg-surface-muted">
            <div
              className={'h-full transition-all duration-200 ' + (urgent ? 'bg-danger' : 'bg-accent')}
              style={{ width: `${Math.round(fraction * 1000) / 10}%` }}
            />
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-4">
        <div className="relative h-viewport overflow-hidden rounded-lg md:h-viewport-lg">
          <ModelViewer
            model={model}
            selectedMesh={null}
            onPick={noop}
            labels={labels}
            homeView={pin3d.camera}
            resetSignal={resetSignal}
            apiRef={api}
          >
            <PinMarker point={pin3d.anchor.point} normal={pin3d.anchor.normal} />
          </ModelViewer>
          <Button
            variant="secondary"
            className="absolute right-2 bottom-2 bg-surface/90 text-sm"
            onClick={() => setResetSignal((n) => n + 1)}
          >
            {t('exam.backToPin')}
          </Button>
        </div>

        <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          {exam.phase === 'question' ? (
            <>
              <p className="text-text-muted">{t('exam.question')}</p>
              <Button className="w-full" onClick={() => dispatch({ type: 'reveal', now: Date.now() })}>
                {t('exam.reveal')}
              </Button>
            </>
          ) : (
            <>
              {exam.revealedByTimeout && (
                <p className="text-sm font-semibold text-danger">{t('exam.timeUp')}</p>
              )}
              <AnswerNames structure={structure} langs={exam.config.answerLangs} side={pin3d.side} />
              <div className="-my-2 flex flex-wrap gap-1">
                <Button variant="ghost" className="text-sm" onClick={() => setEditingName(true)}>
                  {t('names.edit')}
                </Button>
                <ReportButton pinId={pin3d.id} structureId={pin3d.structureId} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="danger"
                  onClick={() => dispatch({ type: 'grade', grade: 'unknown', now: Date.now() })}
                >
                  {t('exam.unknown')}
                </Button>
                <Button
                  variant="success"
                  onClick={() => dispatch({ type: 'grade', grade: 'known', now: Date.now() })}
                >
                  {t('exam.known')}
                </Button>
              </div>
            </>
          )}
        </section>
      </main>
      <NameEditDialog structure={editingName ? structure : null} onClose={() => setEditingName(false)} />
    </div>
  );
}
