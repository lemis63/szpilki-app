import { describe, expect, it } from 'vitest';
import { checkBuiltModel, pipelineConfig } from './config';

function base() {
  return {
    modelId: 'ul-osteo',
    sourceIds: ['bodyparts3d'],
    import: { scale: 0.001 },
    budget: { maxTriangles: 300000, maxBytes: 10485760 },
    meshes: [
      {
        name: 'humerus_R',
        structureId: 'humerus',
        side: 'R',
        source: { file: 'bodyparts3d/humerus.stl', half: '-X' },
        targetTriangles: 15000,
      },
    ],
  };
}

const issues = (cfg: unknown) => {
  const r = pipelineConfig.safeParse(cfg);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('pipelineConfig', () => {
  it('przyjmuje poprawną konfigurację i uzupełnia wartości domyślne', () => {
    const cfg = pipelineConfig.parse(base());
    expect(cfg.compression).toBe('draco');
    expect(cfg.center).toBe('bounds');
    expect(cfg.import.upAxis).toBe('Z');
    expect(cfg.meshes[0]!.mirrorX).toBe(false);
  });

  it('wymaga nazwy mesha zgodnej ze strukturą i stroną', () => {
    const cfg = base();
    cfg.meshes[0]!.side = 'L';
    expect(issues(cfg).join()).toMatch(/musi brzmieć „humerus_L”/);
  });

  it('odrzuca powtórzone nazwy meshy', () => {
    const cfg = base();
    cfg.meshes.push({ ...cfg.meshes[0]! });
    expect(issues(cfg).join()).toMatch(/powtórzona nazwa/);
  });

  it('odrzuca sumę targetTriangles ponad budżet', () => {
    const cfg = base();
    cfg.budget.maxTriangles = 10000;
    expect(issues(cfg).join()).toMatch(/przekracza budżet/);
  });

  it('odrzuca nieobsługiwany format źródła', () => {
    const cfg = base();
    cfg.meshes[0]!.source.file = 'model.fbx';
    expect(issues(cfg).join()).toMatch(/obsługiwane/);
  });
});

describe('checkBuiltModel', () => {
  const cfg = pipelineConfig.parse(base());

  it('akceptuje wynik zgodny z konfiguracją', () => {
    expect(checkBuiltModel(cfg, { meshes: [{ name: 'humerus_R', triangles: 3710 }], bytes: 12_000 })).toEqual(
      [],
    );
  });

  it('wykrywa brakujące i nadmiarowe meshe', () => {
    const out = checkBuiltModel(cfg, { meshes: [{ name: 'Humerus.001', triangles: 10 }], bytes: 100 });
    expect(out.join('\n')).toMatch(/brak mesha „humerus_R”/);
    expect(out.join('\n')).toMatch(/nieoczekiwany mesh „Humerus\.001”/);
  });

  it('pilnuje budżetu trójkątów i rozmiaru', () => {
    const out = checkBuiltModel(cfg, {
      meshes: [{ name: 'humerus_R', triangles: 400_000 }],
      bytes: 20 * 1024 * 1024,
    });
    expect(out.join('\n')).toMatch(/trójkątów 400000/);
    expect(out.join('\n')).toMatch(/rozmiar/);
  });
});

describe('kości nieparzyste', () => {
  it('mesh bez strony: nazwa = struktura', () => {
    const cfg = base();
    cfg.meshes[0] = {
      name: 'os-sacrum',
      structureId: 'os-sacrum',
      source: { file: 'bp3d/FJ3393.obj' },
      targetTriangles: 5000,
    } as never;
    expect(issues(cfg)).toEqual([]);
  });
  it('przyrostek strony bez strony jest błędem', () => {
    const cfg = base();
    cfg.meshes[0] = {
      name: 'os-sacrum_R',
      structureId: 'os-sacrum',
      source: { file: 'bp3d/FJ3393.obj' },
      targetTriangles: 5000,
    } as never;
    expect(issues(cfg).join()).toMatch(/musi brzmieć „os-sacrum”/);
  });
});
