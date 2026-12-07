/**
 * Atlas 3D: model działu na cały ekran, selektor działu jako pływająca pigułka, „Reset” w rogu,
 * karta z nazwą stukniętej kości na dole. Bez edycji nazw (pełna edycja: Ustawienia → Edytuj nazwy struktur).
 */
import { ChevronDown, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { AnswerLang } from '@/core/content/schemas';
import { getModel, getStructure, sections } from '@/content/bundle';
import { ReportButton } from '@/features/feedback/ReportButton';
import { AnswerNames } from '@/features/pin/AnswerNames';
import { ProDialog } from '@/features/pro/ProDialog';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useT } from '@/i18n/useT';
import { track } from '@/lib/analytics';
import { ModelViewer, type ModelViewerLabels } from '@/three/ModelViewer';
import { isWebGLAvailable } from '@/three/webgl';

export function ViewerPage() {
  const { t, lang } = useT();
  const [params, setParams] = useSearchParams();
  const { isSectionUnlocked } = useEntitlements();
  const [proOpen, setProOpen] = useState(false);
  // Zablokowany dział z adresu → pierwszy dostępny (symulacja planu darmowego w dev).
  const requested = sections.find((s) => s.id === params.get('section'));
  const section =
    requested && isSectionUnlocked(requested.id)
      ? requested
      : (sections.find((s) => isSectionUnlocked(s.id)) ?? sections[0]);
  const [selectedMesh, setSelectedMesh] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  // Meshe schowane przez użytkownika (np. mięśnie powierzchowne, żeby stuknąć głębokie). Kasowane przy zmianie działu.
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    if (section) track('section_opened', { sectionId: section.id, mode: 'atlas' });
  }, [section]);
  const webgl = useMemo(() => isWebGLAvailable(), []);
  // Język interfejsu najpierw, łacina pod spodem, trzeci język jako etykieta.
  const langs: AnswerLang[] = lang === 'pl' ? ['pl', 'la', 'en'] : ['en', 'la', 'pl'];

  // Model działu (na razie jeden model na dział).
  const model = useMemo(() => {
    const id = section?.modelIds[0];
    return id ? getModel(id) : undefined;
  }, [section]);

  const labels = useMemo<ModelViewerLabels>(
    () => ({
      loading: (percent) => t('viewer.loading', { percent }),
      contextLost: t('viewer.contextLost'),
      reload: t('viewer.reload'),
    }),
    [t],
  );

  const ref = selectedMesh && model ? model.meshes[selectedMesh] : undefined;
  const structure = ref ? (getStructure(ref.structureId) ?? null) : null;

  return (
    <div className="relative h-dvh overflow-hidden bg-viewport-bg">
      <h1 className="sr-only">{t('viewer.title')}</h1>
      <div className="absolute inset-0">
        {!webgl ? (
          <Message text={t('viewer.noWebgl')} />
        ) : !model ? (
          <Message text={t('viewer.noModel')} />
        ) : (
          <ModelViewer
            key={model.id}
            model={model}
            selectedMesh={selectedMesh}
            onPick={(hit) => setSelectedMesh(hit?.mesh ?? null)}
            labels={labels}
            resetSignal={resetSignal}
            hiddenMeshes={hidden}
          />
        )}
      </div>

      {section && (
        <div className="pt-safe px-safe-4 pointer-events-none absolute inset-x-0 top-0 flex justify-center">
          <label className="pointer-events-auto relative mt-3">
            <span className="sr-only">{t('viewer.section')}</span>
            <select
              value={section.id}
              onChange={(e) => {
                if (!isSectionUnlocked(e.target.value)) {
                  setProOpen(true);
                  return;
                }
                setSelectedMesh(null);
                setHidden([]);
                setParams({ section: e.target.value }, { replace: true });
              }}
              className="glass field-sizing-content min-h-touch max-w-full appearance-none truncate rounded-full border border-border-strong py-2 pr-10 pl-5 text-sm font-semibold text-text"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {isSectionUnlocked(s.id) ? s.names[lang] : t('pro.lockedOption', { name: s.names[lang] })}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              strokeWidth={1.75}
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-text-muted"
            />
          </label>
        </div>
      )}

      <div className="bottom-clear-nav px-safe-4 absolute inset-x-0 flex flex-col items-end gap-2 pb-3">
        {model && webgl && (
          <div className="flex gap-2">
            {hidden.length > 0 && (
              <button
                type="button"
                onClick={() => setHidden([])}
                className="btn-frost inline-flex min-h-touch items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              >
                <Eye size={14} strokeWidth={1.75} aria-hidden />
                {t('viewer.showHidden', { count: hidden.length })}
              </button>
            )}
            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              className="btn-frost inline-flex min-h-touch items-center gap-1.5 rounded-full px-4 text-sm font-medium"
            >
              <RotateCcw size={14} strokeWidth={1.75} aria-hidden />
              {t('viewer.resetView')}
            </button>
          </div>
        )}
        <section className="glass surface-card w-full rounded-lg p-4">
          {structure && selectedMesh ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <AnswerNames structure={structure} langs={langs} side={ref?.side} />
                <ReportButton structureId={structure.id} />
              </div>
              <button
                type="button"
                onClick={() => {
                  setHidden((h) => [...h, selectedMesh]);
                  setSelectedMesh(null);
                }}
                className="btn-frost inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold"
              >
                <EyeOff size={16} strokeWidth={1.75} aria-hidden />
                {t('viewer.hide')}
              </button>
            </div>
          ) : (
            <p className="py-1 text-sm text-text-muted">{t('viewer.tapToSelect')}</p>
          )}
        </section>
      </div>
      <ProDialog open={proOpen} onClose={() => setProOpen(false)} />
    </div>
  );
}

function Message({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6 text-center text-sm text-viewport-text">
      {text}
    </div>
  );
}
