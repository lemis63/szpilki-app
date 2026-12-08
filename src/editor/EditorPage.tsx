/**
 * Ukryty edytor szpilek — TYLKO DEV (zob. CLAUDE.md, sekcja „Ukryty /editor”).
 * Teksty edytora mogą być po polsku bez i18n (narzędzie autora, nie trafia na produkcję).
 * Znacznik poniżej służy `npm run check:no-editor` do wykrycia wycieku do bundla.
 *
 * Przepływ: klik w kość → punkt + normalna → wybór struktury → ujęcie kamery (C / automatyczne) →
 * „Podgląd jak student” → Zapisz (walidacja jak content:check, zapis do content/pins/<dział>.json).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  autoViewCandidates,
  clearanceFor,
  contextDistanceFor,
  contextViewCandidates,
  viewDistanceFor,
  type CameraView,
  type Vec3,
} from '@/core/camera';
import type { Pin, Pin3D } from '@/core/content/schemas';
import { resolveName } from '@/core/names';
import { getModel, getStructure, sections, structures } from '@/content/bundle';
import { ModelViewer, type SightOptions, type ViewerApi } from '@/three/ModelViewer';
import { PinMarker } from '@/three/PinMarker';
import { isWebGLAvailable } from '@/three/webgl';
import type { PickHit } from '@/three/tapPick';
import { Button } from '@/ui/Button';
import { loadPins, savePins, type SaveIssue } from './editorApi';
import {
  chooseVisibleView,
  viewOnSide,
  wholeBonePins,
  wholeBoneTargets,
  type ViewSide,
  draftFromHit,
  draftFromPin,
  draftProblems,
  draftsFromHotspots,
  finalizeDraft,
  upsertPin,
  type LegacyHotspots,
  type PinDraft,
} from './pinLogic';
import { StructurePicker } from './StructurePicker';

export const EDITOR_BUILD_MARKER = '__SZPILKI_EDITOR__';

const legacyFiles = import.meta.glob<LegacyHotspots>('/content/legacy/*.hotspots.json', {
  eager: true,
  import: 'default',
});

const viewerLabels = {
  loading: (p: number) => `Ładowanie modelu… ${p}%`,
  contextLost: 'Utracono kontekst WebGL.',
  reload: 'Wczytaj ponownie',
};

const today = () => new Date().toISOString().slice(0, 10);
const plName = (id: string | null) => {
  const s = id ? getStructure(id) : undefined;
  return s ? resolveName(s, 'pl').text : '—';
};

type Status = { kind: 'info' | 'ok' | 'error'; text: string; issues?: SaveIssue[] } | null;

/** Tkanka miękka (mięsień, więzadło): szpilka na brzuścu/pasmie, można ją chować przy warstwach. Kości — nigdy. */
const isSoft = (tissue: string | undefined) => tissue !== undefined && tissue !== 'bone';

/** Trafienie promienia w mesh (punkt + normalna). */
type Hit = { mesh: string; point: Vec3; normal: Vec3 };

export function EditorPage() {
  const [params, setParams] = useSearchParams();
  const section = sections.find((s) => s.id === params.get('section')) ?? sections[0];
  const model = useMemo(() => (section?.modelIds[0] ? getModel(section.modelIds[0]) : undefined), [section]);
  const api = useRef<ViewerApi>(null);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  const [pins, setPins] = useState<Pin[]>([]);
  const [draft, setDraft] = useState<PinDraft | null>(null);
  const [queue, setQueue] = useState<PinDraft[]>([]);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  /** Strona ciała dla ujęć automatycznych (mięśnie grzbietu: z tyłu). */
  const [viewSide, setViewSide] = useState<ViewSide>('any');

  useEffect(() => {
    if (!section) return;
    loadPins(section.id)
      .then(setPins)
      .catch((e: Error) => setStatus({ kind: 'error', text: e.message }));
  }, [section]);

  const openDraft = useCallback((d: PinDraft | null) => {
    setDraft(d);
    setPreview(false);
    if (d?.camera) api.current?.flyTo(d.camera);
  }, []);

  const handlePick = useCallback(
    (hit: PickHit | null) => {
      if (!hit || !model || !section || preview) return;
      setDraft((d) => {
        if (!d) return draftFromHit(hit, model, section.id);
        // Przesunięcie punktu istniejącego szkicu (struktura i ujęcie zostają).
        const side = model.meshes[hit.mesh]?.side ?? d.side;
        return {
          ...d,
          anchor: { mesh: hit.mesh, point: hit.point, normal: hit.normal },
          ...(side ? { side } : {}),
        };
      });
      setStatus({ kind: 'info', text: `Punkt na ${hit.mesh}. Wybierz strukturę i ujęcie.` });
    },
    [model, section, preview],
  );

  const captureView = useCallback(() => {
    const view = api.current?.getView();
    if (view) setDraft((d) => (d ? { ...d, camera: view } : d));
  }, []);

  /**
   * Opcje widoczności szpilki: kości — wolne okno wokół punktu; mięśnie — szersze okno, które w całości musi leżeć
   * na tym mięśniu (nie na granicy dwóch mięśni). `hidden` — meshe ukryte przy szpilce.
   */
  const sightFor = useCallback(
    (mesh: string, distance: number, hidden: readonly string[] = [], relax = false): SightOptions => {
      const info = model?.meshes[mesh];
      const tissue = info?.tissue;
      // Naczynia i oskrzela to cienkie rurki — okno wokół punktu nie zmieści się na nich; traktujemy je jak kości.
      const muscle = isSoft(tissue) && tissue !== 'artery' && tissue !== 'vein' && !info?.thin;
      // relax: węższe okno — ostatnia próba dla cienkich mięśni (podeszwowy, strzałkowy trzeci…).
      const factor = muscle && !relax ? 2 : 1;
      return { clearance: clearanceFor(distance) * factor, ignore: hidden, surround: muscle };
    },
    [model],
  );

  /** Najlepsze ujęcie automatyczne: pierwszy kandydat, z którego punkt nie jest zasłonięty przez inny mesh. */
  const bestView = useCallback(
    (point: Vec3, normal: Vec3, mesh: string, hidden: readonly string[] = []) => {
      const a = api.current;
      if (!a) return null;
      const distance = viewDistanceFor(a.getMeshRadius(mesh));
      const candidates = autoViewCandidates(point, normal, distance, a.getView().fov).filter((v) =>
        viewOnSide(v, point, viewSide),
      );
      return chooseVisibleView(candidates, (v) =>
        a.isPointVisible(v, point, mesh, sightFor(mesh, distance, hidden)),
      );
    },
    [sightFor, viewSide],
  );

  const autoCapture = useCallback(() => {
    if (!draft) return;
    const best = bestView(draft.anchor.point, draft.anchor.normal, draft.anchor.mesh, draft.hiddenMeshes);
    if (!best) return;
    setDraft({ ...draft, camera: best.view });
    api.current?.flyTo(best.view);
    if (!best.visible)
      setStatus({
        kind: 'error',
        text: 'Żadne ujęcie automatyczne nie pokazuje punktu — ustaw kamerę ręcznie (C).',
      });
  }, [draft, bestView]);

  const togglePreview = useCallback(() => {
    if (!draft?.camera) return;
    setPreview((p) => {
      if (!p) api.current?.flyTo(draft.camera!);
      return !p;
    });
  }, [draft]);

  const persist = useCallback(
    async (next: Pin[], okText: string) => {
      if (!section) return false;
      setBusy(true);
      const res = await savePins(section.id, next);
      setBusy(false);
      if (!res.ok) {
        setStatus({ kind: 'error', text: res.error, issues: res.issues });
        return false;
      }
      setPins(next);
      setStatus({ kind: 'ok', text: okText });
      return true;
    },
    [section],
  );

  const saveDraft = useCallback(async () => {
    if (!draft || draftProblems(draft).length) return;
    const pin = finalizeDraft(draft, pins, today());
    const ok = await persist(upsertPin(pins, pin), `Zapisano ${pin.id} — ${plName(pin.structureId)}`);
    if (!ok) return;
    const [next, ...rest] = queue;
    setQueue(rest);
    openDraft(next ?? null);
  }, [draft, pins, persist, queue, openDraft]);

  const deletePin = useCallback(
    async (id: string) => {
      if (!window.confirm(`Usunąć szpilkę ${id}?`)) return;
      if (
        await persist(
          pins.filter((p) => p.id !== id),
          `Usunięto ${id}`,
        )
      )
        openDraft(null);
    },
    [pins, persist, openDraft],
  );

  const importHotspots = useCallback(() => {
    if (!model || !section || !api.current) return;
    let hidden = 0;
    const drafts = Object.values(legacyFiles).flatMap((legacy) =>
      draftsFromHotspots(
        legacy,
        model,
        section.id,
        pins,
        (id) => Boolean(getStructure(id)),
        (point, normal, mesh) => {
          const best = bestView(point, normal, mesh);
          if (best && !best.visible) hidden++;
          return best?.view ?? null;
        },
      ),
    );
    if (!drafts.length) return setStatus({ kind: 'info', text: 'Brak nowych hotspotów do importu.' });
    const [first, ...rest] = drafts;
    setQueue(rest);
    openDraft(first!);
    setStatus({
      kind: hidden ? 'error' : 'info',
      text:
        `Import: ${drafts.length} szkiców. Sprawdź punkt i ujęcie, potem Zapisz.` +
        (hidden ? ` ${hidden} bez widocznego ujęcia automatycznego — ustaw kamerę ręcznie (C).` : ''),
    });
  }, [model, section, pins, openDraft, bestView]);

  /**
   * Szkice szpilek „na całej kości” dla kości bez takiej szpilki: punkt = pierwsze trafienie promienia
   * z kilku kierunków (przód, bok, przyśrodkowo, tył, góra, dół) w środek kości, ujęcie automatyczne.
   */
  const wholeBones = useCallback(() => {
    const a = api.current;
    if (!model || !section || !a) return;
    const dirs: Vec3[] = [
      [0, 0, 1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
    ];
    const drafts: PinDraft[] = [];
    const missed: string[] = [];
    let peeledCount = 0;
    const inSection = (id: string) => Boolean(getStructure(id)?.sectionIds.includes(section.id));
    for (const mesh of wholeBoneTargets(model, pins, inSection)) {
      const ref = model.meshes[mesh];
      const b = a.getMeshBounds(mesh);
      if (!ref || !b) continue;
      let hit: Hit | null = null;
      for (const d of dirs) {
        const origin: Vec3 = [
          b.center[0] + d[0] * b.radius * 4,
          b.center[1] + d[1] * b.radius * 4,
          b.center[2] + d[2] * b.radius * 4,
        ];
        const h = a.raycastFrom(origin, b.center);
        // Punkt bierzemy tylko, gdy da się go dobrze pokazać (kości w głębi czaszki: szukamy kierunku z „oknem”).
        if (h?.mesh === mesh && bestView(h.point, h.normal, mesh)?.visible) {
          hit = h;
          break;
        }
      }
      // Zapas: środek bryły otaczającej bywa poza kością (np. kręg z długim wyrostkiem kolczystym) i promień
      // trafia najpierw sąsiada — wtedy szukamy punktu tylko na tej kości, z ujęciem, z którego punkt widać.
      for (const d of hit ? [] : dirs) {
        const origin: Vec3 = [
          b.center[0] + d[0] * b.radius * 4,
          b.center[1] + d[1] * b.radius * 4,
          b.center[2] + d[2] * b.radius * 4,
        ];
        const h = a.raycastFrom(origin, b.center, mesh);
        if (h && bestView(h.point, h.normal, mesh)?.visible) {
          hit = h;
          break;
        }
      }
      // Zapasy: punkt na samej kości (żebro — środek bryły leży w pustce), potem próbki z całej powierzchni
      // (kość w głębi, np. klinowa w podstawie czaszki) — pierwszy punkt, który z któregoś kierunku dobrze widać.
      const targets = hit
        ? []
        : [a.getMeshSurfacePoint(mesh), ...a.getMeshSamplePoints(mesh, 120)].filter(
            (p): p is Vec3 => p !== null,
          );
      for (const target of targets) {
        for (const d of dirs) {
          const origin: Vec3 = [
            target[0] + d[0] * b.radius * 4,
            target[1] + d[1] * b.radius * 4,
            target[2] + d[2] * b.radius * 4,
          ];
          const h = a.raycastFrom(origin, target, mesh);
          if (h && bestView(h.point, h.normal, mesh)?.visible) {
            hit = h;
            break;
          }
        }
        if (hit) break;
      }
      // Mięsień głęboki: zdejmujemy warstwy — ujęcie, w którym trzeba ukryć najmniej mięśni powierzchownych
      // (kości nigdy nie chowamy). Ukryte meshe zapisują się w szpilce (hiddenMeshes).
      let peeled = null as { hit: Hit; view: CameraView; hidden: string[] } | null;
      if (!hit && isSoft(ref.tissue)) {
        const distance = viewDistanceFor(b.radius);
        // Najpierw pełne okno, potem (cienkie mięśnie) węższe — wtedy dopuszczamy też ujęcie bez ukrywania.
        for (const relax of [false, true]) {
          for (const target of targets.slice(0, relax ? 121 : 31)) {
            for (const d of dirs) {
              const h = a.raycastFrom(
                [
                  target[0] + d[0] * b.radius * 4,
                  target[1] + d[1] * b.radius * 4,
                  target[2] + d[2] * b.radius * 4,
                ],
                target,
                mesh,
              );
              if (!h) continue;
              for (const view of autoViewCandidates(h.point, h.normal, distance, a.getView().fov)) {
                if (!viewOnSide(view, h.point, viewSide)) continue;
                const blockers = a.blockersOf(view, h.point, mesh, sightFor(mesh, distance, [], relax));
                if ((!relax && !blockers.length) || blockers.some((m) => !isSoft(model.meshes[m]?.tissue)))
                  continue;
                if (peeled && blockers.length >= peeled.hidden.length) continue;
                if (a.isPointVisible(view, h.point, mesh, sightFor(mesh, distance, blockers, relax)))
                  peeled = { hit: h, view, hidden: blockers };
              }
            }
            if (peeled && peeled.hidden.length <= 1) break;
          }
          if (peeled) break;
        }
        if (peeled) {
          hit = peeled.hit;
          if (peeled.hidden.length) peeledCount++;
        }
      }
      if (!hit) {
        missed.push(mesh);
        continue;
      }
      drafts.push({
        structureId: ref.structureId,
        modelId: model.id,
        sectionId: section.id,
        ...(ref.side ? { side: ref.side } : {}),
        anchor: { mesh, point: hit.point, normal: hit.normal },
        camera: peeled ? peeled.view : (bestView(hit.point, hit.normal, mesh)?.view ?? null),
        ...(peeled ? { hiddenMeshes: peeled.hidden } : {}),
        origin: 'auto',
      });
    }
    if (!drafts.length)
      return setStatus({ kind: 'info', text: 'Wszystkie kości mają już szpilkę na całej kości.' });
    const [first, ...rest] = drafts;
    setQueue(rest);
    openDraft(first!);
    setStatus({
      kind: missed.length ? 'error' : 'info',
      text:
        `Szkice „cała kość”: ${drafts.length}. Sprawdź (P) i zapisz pojedynczo albo „Zapisz wszystkie”.` +
        (peeledCount ? ` Z ukrytymi mięśniami powierzchownymi: ${peeledCount}.` : '') +
        (missed.length ? ` Bez punktu: ${missed.join(', ')} — postaw ręcznie.` : ''),
    });
  }, [model, section, pins, openDraft, bestView, sightFor, viewSide]);

  /**
   * Ujęcia „z kontekstem” dla szpilek na całych kościach: kamera dalej, w kadrze sąsiednie kości (np. żeby policzyć żebra).
   * Szkice trafiają do kolejki — autor przegląda (P) i zapisuje. Gdy żadne ujęcie nie pokazuje punktu, szpilka zostaje bez zmian.
   */
  /** Po przebudowie modelu: które szpilki nie pokazują swojego punktu z zapisanego ujęcia (z ukrytymi meshami). */
  const checkVisibility = useCallback(() => {
    const a = api.current;
    if (!model || !a) return;
    const all = pins.filter((p): p is Pin3D => p.kind === '3d' && p.modelId === model.id);
    const bad = all.filter(
      (p) => !a.isPointVisible(p.camera, p.anchor.point, p.anchor.mesh, { ignore: p.hiddenMeshes ?? [] }),
    );
    setStatus({
      kind: bad.length ? 'error' : 'info',
      text: bad.length
        ? `Niewidoczne z własnego ujęcia: ${bad.length} z ${all.length} — ${bad.map((p) => p.id).join(', ')}. Popraw (A / C) albo postaw ponownie.`
        : `Wszystkie ${all.length} szpilek widać z ich ujęć.`,
    });
  }, [model, pins]);

  const contextViews = useCallback(() => {
    const a = api.current;
    const bounds = a?.getModelBounds();
    if (!model || !a || !bounds) return;
    const distance = contextDistanceFor(bounds.radius);
    const drafts: PinDraft[] = [];
    const hidden: string[] = [];
    for (const p of wholeBonePins(model, pins)) {
      const { point, normal, mesh } = p.anchor;
      const candidates = contextViewCandidates(
        point,
        normal,
        bounds.center,
        distance,
        a.getView().fov,
      ).filter((v) => viewOnSide(v, point, viewSide));
      const best = chooseVisibleView(candidates, (v) =>
        a.isPointVisible(v, point, mesh, sightFor(mesh, distance, p.hiddenMeshes)),
      );
      if (best?.visible) drafts.push({ ...draftFromPin(p), camera: best.view });
      else hidden.push(p.id);
    }
    if (!drafts.length)
      return setStatus({ kind: 'info', text: 'Brak szpilek „cała kość” do zmiany ujęcia.' });
    const [first, ...rest] = drafts;
    setQueue(rest);
    openDraft(first!);
    setStatus({
      kind: hidden.length ? 'error' : 'info',
      text:
        `Ujęcia z kontekstem: ${drafts.length}. Sprawdź (P) i „Zapisz wszystkie”.` +
        (hidden.length ? ` Bez widocznego ujęcia (bez zmian): ${hidden.join(', ')}.` : ''),
    });
  }, [model, pins, openDraft, sightFor, viewSide]);

  /** Zapisuje bieżący szkic i całą kolejkę naraz (tylko kompletne szkice). */
  const saveAll = useCallback(async () => {
    const all = [draft, ...queue].filter((d): d is PinDraft => !!d && draftProblems(d).length === 0);
    if (!all.length) return;
    let next = pins;
    for (const d of all) next = upsertPin(next, finalizeDraft(d, next, today()));
    if (await persist(next, `Zapisano ${all.length} szpilek naraz.`)) {
      setQueue([]);
      openDraft(null);
    }
  }, [draft, queue, pins, persist, openDraft]);

  // Skróty klawiszowe (poza polami tekstowymi): C — zapisz ujęcie, A — ujęcie automatyczne, P — podgląd, Esc — anuluj.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === 'c') captureView();
      else if (k === 'a') autoCapture();
      else if (k === 'p') togglePreview();
      else if (k === 'escape') openDraft(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [captureView, autoCapture, togglePreview, openDraft]);

  if (!section || !model) return <p className="p-6">Brak działu lub modelu w content/.</p>;

  const meshStructures = new Set(Object.values(model.meshes).map((m) => m.structureId));
  const pins3d = pins.filter((p): p is Pin3D => p.kind === '3d' && p.modelId === model.id);
  const boneId = draft ? (model.meshes[draft.anchor.mesh]?.structureId ?? null) : null;
  const problems = draft ? draftProblems(draft) : [];

  return (
    <div data-marker={EDITOR_BUILD_MARKER} className="flex min-h-dvh flex-col bg-bg md:h-dvh md:flex-row">
      <div className="relative h-viewport md:h-dvh md:flex-1">
        {webgl ? (
          <ModelViewer
            key={model.id}
            model={model}
            selectedMesh={preview ? null : (draft?.anchor.mesh ?? null)}
            onPick={handlePick}
            labels={viewerLabels}
            pickTolerance={false}
            hiddenMeshes={draft?.hiddenMeshes}
            apiRef={api}
          >
            {!preview &&
              pins3d
                .filter((p) => p.id !== draft?.id)
                .map((p) => (
                  <PinMarker key={p.id} point={p.anchor.point} normal={p.anchor.normal} variant="muted" />
                ))}
            {draft && <PinMarker point={draft.anchor.point} normal={draft.anchor.normal} />}
          </ModelViewer>
        ) : (
          <p className="p-6 text-viewport-text">Brak WebGL w tej przeglądarce.</p>
        )}
        <div className="pointer-events-none absolute top-2 left-2 rounded-sm bg-surface/90 px-2 py-1 text-xs text-text">
          {preview
            ? 'Podgląd jak student — P, aby wrócić'
            : 'Klik w kość = punkt szpilki · C ujęcie · A auto · P podgląd · Esc'}
        </div>
      </div>

      <aside className="flex w-full flex-col gap-4 overflow-y-auto border-border bg-surface p-4 md:w-96 md:border-l">
        <header className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold">Edytor szpilek (dev)</h1>
          <label className="flex items-center justify-between gap-2 text-sm">
            <select
              value={section.id}
              onChange={(e) => {
                setDraft(null);
                setQueue([]);
                setPreview(false);
                setParams({ section: e.target.value });
              }}
              className="min-h-touch flex-1 rounded-md border border-border bg-surface px-2 text-text"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.names.pl}
                </option>
              ))}
            </select>
            <span className="text-xs text-text-muted">{pins3d.length} szp.</span>
          </label>
        </header>

        {status && (
          <div
            className={
              'rounded-md p-2 text-sm ' +
              (status.kind === 'error'
                ? 'bg-danger-soft text-danger'
                : status.kind === 'ok'
                  ? 'bg-success-soft text-success'
                  : 'bg-surface-muted text-text')
            }
          >
            {status.text}
            {status.issues?.map((i) => (
              <div key={`${i.file}${i.path}${i.message}`} className="mt-1 font-mono text-xs">
                {i.path}: {i.message}
              </div>
            ))}
          </div>
        )}

        {!draft ? (
          <p className="text-sm text-text-muted">
            Kliknij punkt na kości, aby postawić nową szpilkę, albo wybierz istniejącą z listy.
          </p>
        ) : (
          <section className="flex flex-col gap-3 rounded-md border border-border p-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-semibold">{draft.id ?? 'Nowa szpilka'}</h2>
              <span className="text-xs text-text-muted">
                {draft.anchor.mesh}
                {draft.origin === 'hotspot'
                  ? ' · z importu'
                  : draft.origin === 'auto'
                    ? ' · automatyczny'
                    : ''}
              </span>
            </div>

            <div className="text-sm">
              Struktura: <strong>{plName(draft.structureId)}</strong>
            </div>
            <StructurePicker
              structures={structures}
              boneId={boneId}
              sectionId={section.id}
              meshStructures={meshStructures}
              value={draft.structureId}
              onChange={(id) => setDraft((d) => (d ? { ...d, structureId: id } : d))}
            />

            <div className="flex flex-col gap-2">
              <div className="text-sm">
                Ujęcie: {draft.camera ? <strong>zapisane</strong> : <span className="text-danger">brak</span>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={captureView}>
                  Zapisz ujęcie (C)
                </Button>
                <Button variant="secondary" onClick={autoCapture}>
                  Automatyczne (A)
                </Button>
                <Button
                  variant="secondary"
                  onClick={togglePreview}
                  disabled={!draft.camera}
                  className="col-span-2"
                >
                  {preview ? 'Zakończ podgląd (P)' : 'Podgląd jak student (P)'}
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={saveDraft} disabled={busy || problems.length > 0} className="flex-1">
                Zapisz szpilkę
              </Button>
              <Button variant="ghost" onClick={() => openDraft(null)}>
                Anuluj
              </Button>
            </div>
            {draft.id && (
              <Button variant="ghost" className="text-danger" onClick={() => deletePin(draft.id!)}>
                Usuń szpilkę
              </Button>
            )}
            {queue.length > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span>W kolejce: {queue.length}</span>
                <Button variant="ghost" className="text-sm" onClick={saveAll} disabled={busy}>
                  Zapisz wszystkie ({queue.length + 1})
                </Button>
              </div>
            )}
          </section>
        )}

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Szpilki działu</h2>
            <div className="flex gap-1">
              <Button variant="ghost" className="text-sm" onClick={importHotspots}>
                Importuj hotspoty
              </Button>
              <Button variant="ghost" className="text-sm" onClick={wholeBones}>
                Szkice: całe kości
              </Button>
              <label className="flex items-center gap-1 text-sm text-text-muted">
                Ujęcia od
                <select
                  value={viewSide}
                  onChange={(e) => setViewSide(e.target.value as ViewSide)}
                  className="rounded-sm border border-border bg-surface px-1 text-text"
                >
                  <option value="any">dowolnie</option>
                  <option value="posterior">z tyłu</option>
                  <option value="anterior">z przodu</option>
                  <option value="right-front">z przodu lub z prawej</option>
                </select>
              </label>
              <Button variant="ghost" className="text-sm" onClick={contextViews}>
                Ujęcia z kontekstem
              </Button>
              <Button variant="ghost" className="text-sm" onClick={checkVisibility}>
                Sprawdź widoczność
              </Button>
              <Button
                variant="ghost"
                className="text-sm"
                onClick={() => navigator.clipboard.writeText(JSON.stringify(pins, null, 2))}
              >
                Kopiuj JSON
              </Button>
            </div>
          </div>
          <ul className="flex flex-col gap-1">
            {pins3d.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => openDraft(draftFromPin(p))}
                  className={
                    'flex w-full items-baseline justify-between gap-2 rounded-sm px-2 py-1 text-left text-sm ' +
                    (draft?.id === p.id ? 'bg-accent-soft text-accent' : 'hover:bg-surface-muted')
                  }
                >
                  <span>{plName(p.structureId)}</span>
                  <span className="font-mono text-xs text-text-muted">{p.id.split('.').pop()}</span>
                </button>
              </li>
            ))}
            {!pins3d.length && <li className="text-sm text-text-muted">Jeszcze brak szpilek.</li>}
          </ul>
        </section>
      </aside>
    </div>
  );
}
