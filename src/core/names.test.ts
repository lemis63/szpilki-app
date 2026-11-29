import { describe, expect, it } from 'vitest';
import type { Structure } from './content/schemas';
import { matchesSearch, resolveName } from './names';

const humerus: Structure = {
  id: 'humerus',
  names: { pl: 'Kość ramienna', la: 'Humerus', en: 'Humerus' },
  sectionIds: ['ul-osteo'],
};
const noEn: Structure = {
  id: 'tuberositas-pronatoria',
  names: { pl: 'Guzowatość mięśnia nawrotnego', la: 'Tuberositas pronatoria' },
  sectionIds: ['ul-osteo'],
};

describe('resolveName', () => {
  it('zwraca nazwę kanoniczną', () => {
    expect(resolveName(humerus, 'pl')).toEqual({
      text: 'Kość ramienna',
      lang: 'pl',
      source: 'canonical',
      fallback: false,
    });
  });

  it('przy braku EN wraca do łaciny i to oznacza', () => {
    expect(resolveName(noEn, 'en')).toMatchObject({
      text: 'Tuberositas pronatoria',
      lang: 'la',
      fallback: true,
    });
  });

  it('paczka uczelniana wygrywa z nazwą kanoniczną', () => {
    const pack = new Map([['humerus', { pl: 'Ramię (kość)' }]]);
    expect(resolveName(humerus, 'pl', { pack })).toMatchObject({ text: 'Ramię (kość)', source: 'pack' });
    expect(resolveName(humerus, 'la', { pack })).toMatchObject({ text: 'Humerus', source: 'canonical' });
  });

  it('nadpisanie użytkownika wygrywa z paczką', () => {
    const pack = new Map([['humerus', { pl: 'Ramię (kość)' }]]);
    const overrides = new Map([['humerus', { pl: 'Kość ramieniowa' }]]);
    expect(resolveName(humerus, 'pl', { pack, overrides })).toMatchObject({
      text: 'Kość ramieniowa',
      source: 'override',
    });
  });

  it('nadpisanie EN usuwa fallback', () => {
    const overrides = new Map([['tuberositas-pronatoria', { en: 'Pronator tuberosity' }]]);
    expect(resolveName(noEn, 'en', { overrides })).toMatchObject({
      text: 'Pronator tuberosity',
      fallback: false,
    });
  });

  it('fallback z EN bierze łacinę z nadpisania, jeśli istnieje', () => {
    const overrides = new Map([['tuberositas-pronatoria', { la: 'Tuberositas musculi pronatoris' }]]);
    expect(resolveName(noEn, 'en', { overrides })).toMatchObject({
      text: 'Tuberositas musculi pronatoris',
      source: 'override',
      fallback: true,
    });
  });
});

describe('nazwy własne', () => {
  it('normalizuje wpis i usuwa nadpisanie, gdy równe domyślnej albo puste', async () => {
    const { normalizeNameInput, overrideToStore } = await import('./names');
    expect(normalizeNameInput('  Kość   ramieniowa  ')).toBe('Kość ramieniowa');
    expect(overrideToStore(humerus, 'pl', '   ')).toBeNull();
    expect(overrideToStore(humerus, 'pl', ' Kość  ramienna ')).toBeNull();
    expect(overrideToStore(humerus, 'pl', 'Kość ramieniowa')).toBe('Kość ramieniowa');
    // brak EN: wpisanie łacińskiej nazwy w polu EN to świadome nadpisanie (fallback ≠ nazwa EN)
    expect(overrideToStore(noEn, 'en', 'Tuberositas pronatoria')).toBe('Tuberositas pronatoria');
  });

  it('buduje warstwę nadpisań i resolveName jej używa', async () => {
    const { buildOverrideLayer } = await import('./names');
    const layer = buildOverrideLayer([
      { structureId: 'humerus', lang: 'pl', value: 'Ramię', updatedAt: 1 },
      { structureId: 'humerus', lang: 'la', value: 'Os humeri', updatedAt: 2 },
    ]);
    expect(layer.get('humerus')).toEqual({ pl: 'Ramię', la: 'Os humeri' });
    expect(resolveName(humerus, 'la', { overrides: layer })).toMatchObject({
      text: 'Os humeri',
      source: 'override',
    });
  });
});

describe('matchesSearch', () => {
  it('szuka bez polskich znaków i wielkości liter, wszystkie słowa', () => {
    expect(matchesSearch(['Kość ramienna', 'Humerus'], 'kosc ram')).toBe(true);
    expect(matchesSearch(['Głowa kości ramiennej'], 'GLOWA')).toBe(true);
    expect(matchesSearch(['Kość ramienna', 'Humerus'], 'humerus ulna')).toBe(false);
  });
  it('słowa z literą „s” nie są dzielone', () => {
    expect(matchesSearch(['Processus coracoideus'], 'processus')).toBe(true);
  });
  it('puste zapytanie pasuje do wszystkiego', () => {
    expect(matchesSearch(['Obojczyk'], '  ')).toBe(true);
  });
});
