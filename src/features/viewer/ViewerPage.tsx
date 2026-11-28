import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getModel, getStructure, sections } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { ModelViewer, type ModelViewerLabels } from '@/three/ModelViewer';
import { isWebGLAvailable } from '@/three/webgl';
import { Button } from '@/ui/Button';
import { Card, Page } from '@/ui/Page';
import { ReportButton } from '@/features/feedback/ReportButton';
import { NameEditDialog } from '@/features/names/NameEditDialog';
import { StructureNamesPanel } from './StructureNamesPanel';

export function ViewerPage() {
  const { t, lang } = useT();
  const [params, setParams] = useSearchParams();
  const section = sections.find((s) => s.id === params.get('section')) ?? sections[0];
  const [selectedMesh, setSelectedMesh] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const webgl = useMemo(() => isWebGLAvailable(), []);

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
    <Page title={t('viewer.title')}>
      {sections.length > 1 && section && (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('viewer.section')}</span>
          <select
            value={section.id}
            onChange={(e) => {
              setSelectedMesh(null);
              setParams({ section: e.target.value }, { replace: true });
            }}
            className="min-h-touch rounded-md border border-border bg-surface px-3 text-base text-text"
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.names[lang]}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="text-sm text-text-muted">{t('viewer.hint')}</p>

      <div className="relative h-viewport overflow-hidden rounded-lg md:h-viewport-lg">
        {!webgl ? (
          <Message text={t('viewer.noWebgl')} />
        ) : !model ? (
          <Message text={t('viewer.noModel')} />
        ) : (
          <>
            <ModelViewer
              key={model.id}
              model={model}
              selectedMesh={selectedMesh}
              onPick={(hit) => setSelectedMesh(hit?.mesh ?? null)}
              labels={labels}
              resetSignal={resetSignal}
            />
            <Button
              variant="secondary"
              className="absolute right-2 bottom-2 bg-surface/90 text-sm"
              onClick={() => setResetSignal((n) => n + 1)}
            >
              {t('viewer.resetView')}
            </Button>
          </>
        )}
      </div>

      <Card className="flex flex-col gap-2">
        <StructureNamesPanel structure={structure} side={ref?.side} />
        {structure && (
          <div className="-mx-2 flex flex-wrap gap-1">
            <Button variant="ghost" className="text-sm" onClick={() => setEditingName(true)}>
              {t('names.edit')}
            </Button>
            <ReportButton structureId={structure.id} />
          </div>
        )}
      </Card>
      <NameEditDialog structure={editingName ? structure : null} onClose={() => setEditingName(false)} />
    </Page>
  );
}

function Message({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center bg-viewport-bg p-6 text-center text-sm text-viewport-text">
      {text}
    </div>
  );
}
