import { describe, expect, it } from 'vitest';
import { autoView } from '@/core/camera';
import type { Model3D, Pin, Pin3D, Structure } from '@/core/content/schemas';
import {
  chooseVisibleView,
  descendantsOf,
  viewOnSide,
  wholeBonePins,
  wholeBoneTargets,
  draftFromHit,
  draftProblems,
  draftsFromHotspots,
  draftFromPin,
  finalizeDraft,
  nextPinId,
  normalizeSearch,
  rankStructures,
  upsertPin,
} from './pinLogic';

const model: Model3D = {
  id: 'ul-osteo',
  src: '/models/ul-osteo.glb',
  contentHash: 'sha256-' + 'a'.repeat(64),
  meshes: {
    humerus_R: { structureId: 'humerus', side: 'R' },
    radius_R: { structureId: 'radius', side: 'R' },
  },
  sourceIds: ['bodyparts3d'],
};

const s = (id: string, pl: string, la: string, partOf?: string): Structure => ({
  id,
  names: { pl, la },
  sectionIds: ['ul-osteo'],
  ...(partOf ? { partOf } : {}),
});
const structures = [
  s('radius', 'Kość promieniowa', 'Radius'),
  s('caput-radii', 'Głowa kości promieniowej', 'Caput radii', 'radius'),
  s('humerus', 'Kość ramienna', 'Humerus'),
  s('caput-humeri', 'Głowa kości ramiennej', 'Caput humeri', 'humerus'),
  s('tuberculum-majus-humeri', 'Guzek większy kości ramiennej', 'Tuberculum majus humeri', 'humerus'),
];

const pin = (id: string, structureId = 'caput-humeri'): Pin3D => ({
  id,
  kind: '3d',
  structureId,
  sectionId: 'ul-osteo',
  side: 'R',
  createdAt: '2026-11-28',
  modelId: 'ul-osteo',
  anchor: { mesh: 'humerus_R', point: [0, 0, 0], normal: [0, 0, 1] },
  camera: { position: [0, 0, 1], target: [0, 0, 0], fov: 35 },
});

describe('nextPinId', () => {
  it('zaczyna od 0001 i bierze najwyższy numer + 1', () => {
    expect(nextPinId([], 'ul-osteo')).toBe('p3d.ul-osteo.0001');
    expect(nextPinId([pin('p3d.ul-osteo.0001'), pin('p3d.ul-osteo.0007')], 'ul-osteo')).toBe(
      'p3d.ul-osteo.0008',
    );
  });
  it('nie miesza działów ani rodzajów szpilek', () => {
    const pins: Pin[] = [pin('p3d.inny.0042')];
    expect(nextPinId(pins, 'ul-osteo')).toBe('p3d.ul-osteo.0001');
    expect(nextPinId([pin('p3d.ul-osteo.0005')], 'ul-osteo', '2d')).toBe('p2d.ul-osteo.0001');
  });
});

describe('wyszukiwanie struktur', () => {
  it('normalizuje polskie znaki', () => {
    expect(normalizeSearch('Głowa KOŚCI ramiennej')).toBe('glowa kosci ramiennej');
  });
  it('bez frazy pokazuje kość trafionego mesha i jej części, kość pierwsza', () => {
    expect(rankStructures(structures, '', 'humerus').map((x) => x.id)).toEqual([
      'humerus',
      'caput-humeri',
      'tuberculum-majus-humeri',
    ]);
  });
  it('szuka po PL i LA bez polskich znaków, z preferencją bieżącej kości', () => {
    expect(rankStructures(structures, 'glowa', 'humerus').map((x) => x.id)).toEqual([
      'caput-humeri',
      'caput-radii',
    ]);
    expect(rankStructures(structures, 'tuberculum maj', null).map((x) => x.id)).toEqual([
      'tuberculum-majus-humeri',
    ]);
  });
});

describe('szkic szpilki', () => {
  const hit = {
    mesh: 'humerus_R',
    point: [0.1, 0.2, 0.3] as [number, number, number],
    normal: [0, 0, 1] as [number, number, number],
  };

  it('z kliknięcia bierze stronę z mesha i wymaga struktury oraz ujęcia', () => {
    const d = draftFromHit(hit, model, 'ul-osteo');
    expect(d.side).toBe('R');
    expect(draftProblems(d)).toEqual(['structure', 'camera']);
  });

  it('po uzupełnieniu daje szpilkę z nowym id i dzisiejszą datą', () => {
    const d = {
      ...draftFromHit(hit, model, 'ul-osteo'),
      structureId: 'caput-humeri',
      camera: {
        position: [0, 0, 1] as [number, number, number],
        target: [0, 0, 0] as [number, number, number],
        fov: 35,
      },
    };
    const p = finalizeDraft(d, [pin('p3d.ul-osteo.0003')], '2026-11-29');
    expect(p.id).toBe('p3d.ul-osteo.0004');
    expect(p.createdAt).toBe('2026-11-29');
    expect(p.anchor.mesh).toBe('humerus_R');
  });

  it('upsertPin podmienia istniejącą szpilkę po id', () => {
    const pins = [pin('p3d.ul-osteo.0001'), pin('p3d.ul-osteo.0002')];
    const changed = { ...pin('p3d.ul-osteo.0002'), structureId: 'humerus' };
    expect(upsertPin(pins, changed).map((p) => p.structureId)).toEqual(['caput-humeri', 'humerus']);
    expect(upsertPin(pins, pin('p3d.ul-osteo.0003'))).toHaveLength(3);
  });
});

describe('import hotspotów', () => {
  const legacy = {
    modelId: 'ul-osteo',
    mesh: 'humerus_R',
    hotspots: {
      'caput-humeri': {
        position: [0, 0.3, 0] as [number, number, number],
        normal: [-1, 0, 0] as [number, number, number],
      },
      'tuberculum-majus-humeri': {
        position: [0.02, 0.28, 0] as [number, number, number],
        normal: [1, 0, 0] as [number, number, number],
      },
      'nieznana-struktura': {
        position: [0, 0, 0] as [number, number, number],
        normal: [0, 0, 1] as [number, number, number],
      },
    },
  };
  const known = (id: string) => structures.some((x) => x.id === id);
  const viewFor = (p: [number, number, number], n: [number, number, number]) => autoView(p, n, 0.45, 35);

  it('tworzy szkice z automatycznym ujęciem i pomija zajęte oraz nieznane struktury', () => {
    const drafts = draftsFromHotspots(
      legacy,
      model,
      'ul-osteo',
      [pin('p3d.ul-osteo.0001', 'caput-humeri')],
      known,
      viewFor,
    );
    expect(drafts.map((d) => d.structureId)).toEqual(['tuberculum-majus-humeri']);
    expect(drafts[0]!.camera!.target).toEqual([0.02, 0.28, 0]);
    expect(drafts[0]!.camera!.position[0]).toBeGreaterThan(0.02); // kamera po stronie normalnej (+X)
    expect(drafts[0]!.side).toBe('R');
  });

  it('ignoruje hotspoty innego modelu', () => {
    expect(draftsFromHotspots({ ...legacy, modelId: 'inny' }, model, 'ul-osteo', [], known, viewFor)).toEqual(
      [],
    );
  });
});

describe('chooseVisibleView', () => {
  const v = (z: number) => ({
    position: [0, 0, z] as [number, number, number],
    target: [0, 0, 0] as [number, number, number],
    fov: 35,
  });
  it('bierze pierwsze widoczne ujęcie', () => {
    expect(chooseVisibleView([v(1), v(2), v(3)], (x) => x.position[2] >= 2)).toEqual({
      view: v(2),
      visible: true,
    });
  });
  it('gdy żadne nie jest widoczne — pierwszy kandydat z flagą', () => {
    expect(chooseVisibleView([v(1), v(2)], () => false)).toEqual({ view: v(1), visible: false });
    expect(chooseVisibleView([], () => true)).toBeNull();
  });
});

describe('hierarchia struktur', () => {
  const tree = [
    s('os-coxae', 'Kość miedniczna', 'Os coxae'),
    s('os-ilium', 'Kość biodrowa', 'Os ilium', 'os-coxae'),
    s('crista-iliaca', 'Grzebień biodrowy', 'Crista iliaca', 'os-ilium'),
    s('acetabulum', 'Panewka', 'Acetabulum', 'os-coxae'),
    s('femur', 'Kość udowa', 'Femur'),
  ];
  it('descendantsOf zbiera wszystkie poziomy', () => {
    expect([...descendantsOf(tree, 'os-coxae')].sort()).toEqual([
      'acetabulum',
      'crista-iliaca',
      'os-coxae',
      'os-ilium',
    ]);
  });
  it('lista dla kości pokazuje też cechy części kości (wnuki)', () => {
    expect(rankStructures(tree, '', 'os-coxae').map((x) => x.id)).toContain('crista-iliaca');
  });
});

describe('wholeBoneTargets', () => {
  it('zwraca meshe bez szpilki na całej kości', () => {
    expect(wholeBoneTargets(model, [])).toEqual(['humerus_R', 'radius_R']);
    expect(wholeBoneTargets(model, [{ ...pin('p3d.ul-osteo.0001', 'humerus') }])).toEqual(['radius_R']);
    // szpilka na cesze kości nie liczy się jako szpilka na całej kości
    expect(wholeBoneTargets(model, [pin('p3d.ul-osteo.0002', 'caput-humeri')])).toEqual([
      'humerus_R',
      'radius_R',
    ]);
  });
  it('pomija meshe-oparcia z innych działów', () => {
    expect(wholeBoneTargets(model, [], (id) => id !== 'radius')).toEqual(['humerus_R']);
  });
});

describe('cechy ogólne działu', () => {
  const spine: Structure[] = [
    {
      id: 'vertebra-cervicalis-v',
      names: { pl: 'Kręg szyjny C5', la: 'Vertebra cervicalis V' },
      sectionIds: ['spine'],
    },
    { id: 'atlas', names: { pl: 'Atlas (C1)', la: 'Atlas' }, sectionIds: ['spine'] },
    {
      id: 'processus-spinosus',
      names: { pl: 'Wyrostek kolczysty', la: 'Processus spinosus' },
      sectionIds: ['spine'],
    },
    {
      id: 'dens-axis',
      names: { pl: 'Ząb obrotnika', la: 'Dens axis' },
      sectionIds: ['spine'],
      partOf: 'axis',
    },
    { id: 'femur', names: { pl: 'Kość udowa', la: 'Femur' }, sectionIds: ['ll'] },
  ];
  const meshStructures = new Set(['vertebra-cervicalis-v', 'atlas', 'axis']);
  it('kręg bez własnych części: kręg, potem cechy ogólne działu (bez innych kręgów i obcych działów)', () => {
    expect(
      rankStructures(spine, '', 'vertebra-cervicalis-v', { sectionId: 'spine', meshStructures }).map(
        (x) => x.id,
      ),
    ).toEqual(['vertebra-cervicalis-v', 'processus-spinosus']);
  });
});

describe('wholeBonePins', () => {
  it('wybiera tylko szpilki, których struktura to kość pod szpilką', () => {
    const pins = [pin('p3d.ul-osteo.0001', 'humerus'), pin('p3d.ul-osteo.0002', 'caput-humeri')];
    expect(wholeBonePins(model, pins).map((p) => p.id)).toEqual(['p3d.ul-osteo.0001']);
  });
});

describe('wholeBoneTargets — kości z obu stron', () => {
  it('jedna szpilka na strukturę: pierwszy mesh (prawy)', () => {
    const skull: Model3D = {
      ...model,
      meshes: {
        'os-parietale_R': { structureId: 'os-parietale', side: 'R' },
        'os-parietale_L': { structureId: 'os-parietale', side: 'L' },
        vomer: { structureId: 'vomer' },
      },
    };
    expect(wholeBoneTargets(skull, [])).toEqual(['os-parietale_R', 'vomer']);
  });
});

describe('ukryte meshe (warstwy mięśni)', () => {
  it('przechodzą z szpilki do szkicu i z powrotem (posortowane), puste znikają', () => {
    const p: Pin3D = { ...pin('p3d.ul-osteo.0001', 'humerus'), hiddenMeshes: ['radius_R'] };
    const d = draftFromPin(p);
    expect(d.hiddenMeshes).toEqual(['radius_R']);
    expect(finalizeDraft({ ...d, hiddenMeshes: ['z_R', 'a_R'] }, [], '2026-11-29').hiddenMeshes).toEqual([
      'a_R',
      'z_R',
    ]);
    expect('hiddenMeshes' in finalizeDraft({ ...d, hiddenMeshes: [] }, [], '2026-11-29')).toBe(false);
  });
});

describe('viewOnSide', () => {
  const v = (z: number) => ({
    position: [0, 0, z] as [number, number, number],
    target: [0, 0, 0] as [number, number, number],
    fov: 35,
  });
  it('z tyłu = kamera po stronie −Z punktu, z przodu = +Z, dowolnie = zawsze', () => {
    expect(viewOnSide(v(-1), [0, 0, 0], 'posterior')).toBe(true);
    expect(viewOnSide(v(1), [0, 0, 0], 'posterior')).toBe(false);
    expect(viewOnSide(v(1), [0, 0, 0], 'anterior')).toBe(true);
    expect(viewOnSide(v(1), [0, 0, 0], 'any')).toBe(true);
  });
  it('z przodu lub z prawej: nigdy od strony przyśrodkowej (+X) ani z tyłu', () => {
    const at = (x: number, z: number) => ({
      position: [x, 0, z] as [number, number, number],
      target: [0, 0, 0] as [number, number, number],
      fov: 35,
    });
    expect(viewOnSide(at(0, 1), [0, 0, 0], 'right-front')).toBe(true);
    expect(viewOnSide(at(-1, 0), [0, 0, 0], 'right-front')).toBe(true);
    expect(viewOnSide(at(1, 0), [0, 0, 0], 'right-front')).toBe(false);
    expect(viewOnSide(at(0, -1), [0, 0, 0], 'right-front')).toBe(false);
    expect(viewOnSide(at(-0.6, -0.6), [0, 0, 0], 'right-front')).toBe(false);
    const steep = {
      position: [0, -1, 0.3] as [number, number, number],
      target: [0, 0, 0] as [number, number, number],
      fov: 35,
    };
    expect(viewOnSide(steep, [0, 0, 0], 'right-front')).toBe(false);
  });
});
