/**
 * Wspólny ekran szpilki (Egzamin i Trening): scena 3D na cały ekran z przelotem do ujęcia szpilki,
 * u góry zamknięcie + postęp + czas, na dole karta „Pokaż odpowiedź” → nazwy + Zgłoś błąd + Nie znam / Znam.
 * Logika trybu (czas, kolejka, zapis) zostaje w ekranie trybu — tu tylko prezentacja.
 * Edycji nazw tu nie ma — pełna edycja: Ustawienia → Edytuj nazwy struktur.
 */
import { Check, Crosshair, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AnswerLang, Pin3D } from '@/core/content/schemas';
import type { Grade } from '@/core/session';
import { getModel, getStructure } from '@/content/bundle';
import { ReportButton } from '@/features/feedback/ReportButton';
import { useT } from '@/i18n/useT';
import { ModelViewer, type ModelViewerLabels, type ViewerApi } from '@/three/ModelViewer';
import { PinMarker } from '@/three/PinMarker';
import { Button } from '@/ui/Button';
import { ProgressBar } from '@/ui/Page';
import { AnswerNames } from './AnswerNames';

const noop = () => {};

export function PinScreen({
  pin,
  title,
  subtitle,
  progress,
  progressLabel,
  timer,
  onClose,
  revealed,
  revealedNote,
  answerLangs,
  onReveal,
  onGrade,
}: {
  pin: Pin3D;
  /** Np. „Szpilka 4 / 10” albo „Trening”. */
  title: string;
  /** Mała linia pod tytułem (np. statystyki treningu). */
  subtitle?: string;
  /** Postęp 0–1 (pasek pod tytułem) i jego etykieta (np. „40%”). */
  progress?: number;
  progressLabel?: string;
  /** Pozostały czas (egzamin z limitem). */
  timer?: { seconds: number; urgent: boolean; label: string };
  onClose: () => void;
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
    <div className="relative h-dvh overflow-hidden bg-viewport-bg">
      <div className="absolute inset-0">
        <ModelViewer
          model={model}
          selectedMesh={null}
          onPick={noop}
          labels={labels}
          homeView={pin.camera}
          hiddenMeshes={pin.hiddenMeshes}
          resetSignal={resetSignal}
          apiRef={api}
        >
          <PinMarker point={pin.anchor.point} normal={pin.anchor.normal} />
        </ModelViewer>
      </div>

      <header className="pt-safe pointer-events-none absolute inset-x-0 top-0">
        <div className="mx-auto flex max-w-content items-center gap-3 px-4 pt-3">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('exam.quit')}
            className="glass pointer-events-auto flex size-touch shrink-0 items-center justify-center rounded-full border border-border-strong text-text"
          >
            <X size={18} strokeWidth={1.75} aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-semibold text-text">{title}</span>
              {progressLabel && (
                <span className="text-xs text-text-subtle tabular-nums">{progressLabel}</span>
              )}
            </div>
            {progress !== undefined && <ProgressBar value={progress} />}
            {subtitle && <span className="truncate text-xs text-text-muted">{subtitle}</span>}
          </div>
          {timer && (
            <span
              aria-label={timer.label}
              className={
                'glass flex min-h-touch shrink-0 items-center rounded-full border px-4 text-sm font-semibold tabular-nums ' +
                (timer.urgent ? 'border-danger-border text-danger' : 'border-border-strong text-text')
              }
            >
              {formatClock(timer.seconds)}
            </span>
          )}
        </div>
      </header>

      <div className="pb-safe absolute inset-x-0 bottom-0">
        <div className="mx-auto flex max-w-content flex-col items-end gap-2 px-4 pb-3">
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            aria-label={t('exam.backToPin')}
            title={t('exam.backToPin')}
            className="btn-frost flex size-touch items-center justify-center rounded-full"
          >
            <Crosshair size={18} strokeWidth={1.75} aria-hidden />
          </button>

          <section className="glass surface-card flex w-full flex-col gap-4 rounded-xl p-4">
            {!revealed ? (
              <>
                <p className="text-text-muted">{t('exam.question')}</p>
                <Button className="h-touch-lg w-full" onClick={onReveal}>
                  {t('exam.reveal')}
                </Button>
              </>
            ) : (
              <>
                {revealedNote}
                <div className="flex items-start justify-between gap-3">
                  <AnswerNames structure={structure} langs={answerLangs} side={pin.side} />
                  <ReportButton pinId={pin.id} structureId={pin.structureId} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="danger" className="h-touch-lg" onClick={() => onGrade('unknown')}>
                    {t('exam.unknown')}
                  </Button>
                  <Button className="h-touch-lg" onClick={() => onGrade('known')}>
                    <Check size={18} strokeWidth={2} aria-hidden />
                    {t('exam.known')}
                  </Button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/** Sekundy → „00:42”. */
function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
