import { describe, expect, it } from 'vitest';
import { validateContent, type ContentInput } from './validate';

const HASH = 'sha256-' + 'a'.repeat(64);

function fixture(): ContentInput {
  return {
    structures: [
      {
        file: 'structures/a.json',
        data: [
          {
            id: 'humerus',
            names: { pl: 'Kość ramienna', la: 'Humerus', en: 'Humerus' },
            sectionIds: ['ul-osteo'],
            paired: true,
          },
          {
            id: 'caput-humeri',
            names: { pl: 'Głowa kości ramiennej', la: 'Caput humeri' },
            sectionIds: ['ul-osteo'],
            partOf: 'humerus',
            paired: true,
          },
        ],
      },
    ],
    sections: {
      file: 'sections.json',
      data: [
        {
          id: 'ul-osteo',
          names: { pl: 'Osteologia', en: 'Osteology' },
          modelIds: ['humerus-test'],
          plateIds: [],
          order: 1,
        },
      ],
    },
    sources: {
      file: 'sources.json',
      data: [
        {
          id: 'bodyparts3d',
          title: 'BodyParts3D',
          license: 'CC BY-SA',
          url: 'https://example.org',
          modified: true,
        },
      ],
    },
    models: [
      {
        file: 'models/humerus-test.json',
        data: {
          id: 'humerus-test',
          src: '/models/humerus-test.glb',
          contentHash: HASH,
          meshes: { humerus_R: { structureId: 'humerus', side: 'R' } },
          sourceIds: ['bodyparts3d'],
        },
      },
    ],
    plates: [],
    pins: [
      {
        file: 'pins/ul-osteo.json',
        data: [
          {
            id: 'p3d.ul-osteo.0001',
            kind: '3d',
            structureId: 'caput-humeri',
            sectionId: 'ul-osteo',
            side: 'R',
            createdAt: '2026-11-28',
            modelId: 'humerus-test',
            anchor: { mesh: 'humerus_R', point: [0, 0.1, 0], normal: [0, 1, 0] },
            camera: { position: [0, 0.2, 0.5], target: [0, 0.1, 0], fov: 35 },
          },
        ],
      },
    ],
  };
}

const assets = { hashOf: (p: string) => (p === '/models/humerus-test.glb' ? HASH : null) };

function messages(input: ContentInput, a = assets) {
  return validateContent(input, a).issues.map((i) => `${i.path}: ${i.message}`);
}

/** Zwraca pierwszy element tablicy `data` danego pliku (do modyfikacji w teście). */
function first(raw: { data: unknown }): Record<string, unknown> {
  return (raw.data as Record<string, unknown>[])[0]!;
}

describe('validateContent', () => {
  it('przepuszcza poprawną treść', () => {
    const { issues, bundle } = validateContent(fixture(), assets);
    expect(issues).toEqual([]);
    expect(bundle.structures).toHaveLength(2);
    expect(bundle.pins).toHaveLength(1);
  });

  it('wymaga nazwy łacińskiej, a EN jest opcjonalne', () => {
    const input = fixture();
    first(input.structures[0]!).names = { pl: 'Kość ramienna' };
    expect(messages(input)).toContainEqual(expect.stringMatching(/^0\.names\.la:/));
  });

  it('odrzuca nieznane klucze (literówki)', () => {
    const input = fixture();
    first(input.structures[0]!).nmes = {};
    expect(messages(input).join()).toMatch(/nmes/);
  });

  it('odrzuca id niebędące kebab-case', () => {
    const input = fixture();
    first(input.structures[0]!).id = 'Caput Humeri';
    expect(messages(input).join()).toMatch(/kebab-case/);
  });

  it('wykrywa zduplikowane id struktur w różnych plikach', () => {
    const input = fixture();
    input.structures.push({ file: 'structures/b.json', data: [first(input.structures[0]!)] });
    expect(messages(input).join()).toMatch(/zduplikowane id struktury „humerus”/);
  });

  it('wykrywa nieistniejące partOf i dział', () => {
    const input = fixture();
    const s = (input.structures[0]!.data as Record<string, unknown>[])[1]!;
    s.partOf = 'femur';
    s.sectionIds = ['ll-osteo'];
    const out = messages(input).join('\n');
    expect(out).toMatch(/nieznana struktura „femur”/);
    expect(out).toMatch(/nieznany dział „ll-osteo”/);
  });

  it('wykrywa szpilkę wskazującą nieistniejącą strukturę i mesh', () => {
    const input = fixture();
    const p = first(input.pins[0]!);
    p.structureId = 'nie-ma';
    p.anchor = { mesh: 'radius_R', point: [0, 0, 0], normal: [0, 1, 0] };
    const out = messages(input).join('\n');
    expect(out).toMatch(/nieznana struktura „nie-ma”/);
    expect(out).toMatch(/nie ma mesha „radius_R”/);
  });

  it('sprawdza ukryte meshe szpilki (warstwy mięśni)', () => {
    const input = fixture();
    const p = first(input.pins[0]!);
    p.hiddenMeshes = ['radius_R', (p.anchor as { mesh: string }).mesh];
    const out = messages(input).join('\n');
    expect(out).toMatch(/hiddenMeshes.*nie ma mesha „radius_R”/);
    expect(out).toMatch(/nie może ukrywać własnego mesha/);
  });

  it('wykrywa wskazanie wycofanej struktury', () => {
    const input = fixture();
    const s = (input.structures[0]!.data as Record<string, unknown>[])[1]!;
    s.deprecated = { replacedBy: 'humerus' };
    expect(messages(input).join()).toMatch(/struktura wycofana/);
  });

  it('wykrywa zmieniony plik modelu (contentHash) i brak pliku', () => {
    const changed = { hashOf: () => 'sha256-' + 'b'.repeat(64) };
    expect(messages(fixture(), changed).join()).toMatch(/zmienił się/);
    const missing = { hashOf: () => null };
    expect(messages(fixture(), missing).join()).toMatch(/brak pliku public\/models\/humerus-test\.glb/);
  });

  it('pilnuje konwencji nazwy mesha <structureId>_<strona>', () => {
    const input = fixture();
    const m = input.models[0]!.data as Record<string, unknown>;
    m.meshes = { humerus_R: { structureId: 'caput-humeri', side: 'R' } };
    expect(messages(input).join()).toMatch(/powinna brzmieć „caput-humeri_R”/);
  });

  it('odrzuca stronę dla struktury nieparzystej', () => {
    const input = fixture();
    (input.structures[0]!.data as Record<string, unknown>[])[1]!.paired = false;
    expect(messages(input).join()).toMatch(/nieparzysta/);
  });

  it('wykrywa model w dziale, którego nie ma', () => {
    const input = fixture();
    first(input.sections).modelIds = ['nie-ma'];
    expect(messages(input).join()).toMatch(/nieznany model „nie-ma”/);
  });
});

describe('kości nieparzyste', () => {
  function withSacrum(meshes: Record<string, unknown>) {
    const input = fixture();
    (input.structures[0]!.data as Record<string, unknown>[]).push({
      id: 'os-sacrum',
      names: { pl: 'Kość krzyżowa', la: 'Os sacrum' },
      sectionIds: ['ul-osteo'],
      paired: false,
    });
    (input.models[0]!.data as Record<string, unknown>).meshes = { humerus_R: { structureId: 'humerus', side: 'R' }, ...meshes };
    return input;
  }

  it('mesh bez strony nazywa się jak struktura', () => {
    expect(messages(withSacrum({ 'os-sacrum': { structureId: 'os-sacrum' } }))).toEqual([]);
  });

  it('mesh z przyrostkiem strony bez strony w opisie jest błędem', () => {
    expect(messages(withSacrum({ 'os-sacrum_R': { structureId: 'os-sacrum' } })).join()).toMatch(
      /powinna brzmieć „os-sacrum”/,
    );
  });
});
