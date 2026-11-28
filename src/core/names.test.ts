import { describe, expect, it } from 'vitest';
import type { Structure } from './content/schemas';
import { resolveName } from './names';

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
