import { describe, expect, it } from 'vitest';
import { getModel, getStructure, models, sections, sources, structures } from './bundle';

describe('content bundle', () => {
  it('wczytuje treść działu ul-osteo', () => {
    expect(structures.length).toBeGreaterThan(50);
    expect(sections.map((s) => s.id)).toContain('ul-osteo');
    expect(sources.length).toBeGreaterThan(0);
  });

  it('każdy mesh modelu wskazuje istniejącą strukturę', () => {
    expect(models.length).toBeGreaterThan(0);
    for (const model of models)
      for (const ref of Object.values(model.meshes)) expect(getStructure(ref.structureId)).toBeDefined();
  });

  it('modele działów istnieją', () => {
    for (const section of sections) for (const id of section.modelIds) expect(getModel(id)).toBeDefined();
  });
});
