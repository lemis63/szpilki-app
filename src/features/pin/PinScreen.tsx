/**
 * Wspólny ekran szpilki (Egzamin i Trening): pasek u góry, scena 3D z przelotem do ujęcia szpilki,
 * panel „Pokaż odpowiedź” → nazwy + Edytuj nazwę / Zgłoś błąd + Nie znam / Znam.
 * Logika trybu (czas, kolejka, zapis) zostaje w ekranie trybu — tu tylko prezentacja.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AnswerLang, Pin3D } from '@/core/content/schemas';
import type { Grade } from '@/core/session';
import { getModel, getStructure } from '@/content/bundle';
import { ReportButton } from '@/features/feedback/ReportButton';
import { NameEditDialog } from '@/features/names/NameEditDialog';
import { useT } from '@/i18n/useT';
import { ModelViewer, type ModelViewerLabels, type ViewerApi } from '@/three/ModelViewer';
import { PinMarker } from '@/three/PinMarker';
import { Button } from '@/ui/Button';
import { AnswerNames } from './AnswerNames';

const noop = () => {};

export function PinScreen({
  pin,
  header,
  headerBottom,
  revealed,
  revealedNote,
  answerLangs,
  onReveal,
  onGrade,
}: {
  pin: Pin3D;
  /** Zawartość paska u góry (postęp, czas, Zakończ). */
  header: ReactNode;
  /** Pod paskiem (np. pasek czasu). */
  headerBottom?: ReactNode;
  revealed: boolean;
  /** Nad odpowiedzią (np. „Koniec czasu”). */
  revealedNote?: ReactNode;
  answerLangs: readonly AnswerLang[];
  onReveal: () => void;
  onGrade: (grade: Grade) => void;
}) {
  const { t } = useT();
  const api = useRef<ViewerApi>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const model = getModel(pin.modelId);
  const structure = getStructure(pin.structureId);

  // Przelot kamery do ujęcia każdej kolejnej szpilki (pierwszą ustawia homeView przy ładowaniu).
  const firstPin = useRef(true);
  useEffect(() => {
    if (firstPin.current) firstPin.current = false;
    else api.current?.flyTo(pin.camera);
  }, [pin]);

  const labels = useMemo<ModelViewerLabels>(
    () => ({
      loading: (percent) => t('viewer.loading', { percent }),
      contextLost: t('viewer.contextLost'),
      reload: t('viewer.reload'),
    }),
    [t],
  );

  if (!model || !structure) return null;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-safe sticky top-0 z-10 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">{header}</div>
        {headerBottom}
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-4">
        <div className="relative h-viewport overflow-hidden rounded-lg md:h-viewport-lg">
          <ModelViewer
            model={model}
            selectedMesh={null}
            onPick={noop}
            labels={labels}
            homeView={pin.camera}
            resetSignal={resetSignal}
            apiRef={api}
          >
            <PinMarker point={pin.anchor.point} normal={pin.anchor.normal} />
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
          {!revealed ? (
            <>
              <p className="text-text-muted">{t('exam.question')}</p>
              <Button className="w-full" onClick={onReveal}>
                {t('exam.reveal')}
              </Button>
            </>
          ) : (
            <>
              {revealedNote}
              <AnswerNames structure={structure} langs={answerLangs} side={pin.side} />
              <div className="-my-2 flex flex-wrap gap-1">
                <Button variant="ghost" className="text-sm" onClick={() => setEditingName(true)}>
                  {t('names.edit')}
                </Button>
                <ReportButton pinId={pin.id} structureId={pin.structureId} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="danger" onClick={() => onGrade('unknown')}>
                  {t('exam.unknown')}
                </Button>
                <Button variant="success" onClick={() => onGrade('known')}>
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
