import { useMemo, useState } from 'react';
import { getModel, getStructure, sections } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { ModelViewer, type ModelViewerLabels } from '@/three/ModelViewer';
import { isWebGLAvailable } from '@/three/webgl';
import { Button } from '@/ui/Button';
import { Card, Page } from '@/ui/Page';
import { StructureNamesPanel } from './StructureNamesPanel';

export function ViewerPage() {
  const { t } = useT();
  const [selectedMesh, setSelectedMesh] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  // Na razie: pierwszy model pierwszego działu (wybór działu/modelu dojdzie z kolejnymi modelami).
  const model = useMemo(() => {
    const id = sections[0]?.modelIds[0];
    return id ? getModel(id) : undefined;
  }, []);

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
      <p className="text-sm text-text-muted">{t('viewer.hint')}</p>

      <div className="relative h-viewport overflow-hidden rounded-lg md:h-viewport-lg">
        {!webgl ? (
          <Message text={t('viewer.noWebgl')} />
        ) : !model ? (
          <Message text={t('viewer.noModel')} />
        ) : (
          <>
            <ModelViewer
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

      <Card>
        <StructureNamesPanel structure={structure} side={ref?.side} />
      </Card>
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
