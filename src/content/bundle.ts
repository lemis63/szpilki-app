/**
 * Treść wbudowana w aplikację w czasie budowania (Vite import.meta.glob z /content).
 * Poprawność gwarantuje `npm run content:check` w CI — tutaj tylko typy (Zod nie trafia do bundla).
 */
import type { Model3D, Pin, Section, Source, Structure } from '@/core/content/schemas';

const structureFiles = import.meta.glob<Structure[]>('/content/structures/*.json', {
  eager: true,
  import: 'default',
});
const modelFiles = import.meta.glob<Model3D>('/content/models/*.json', { eager: true, import: 'default' });
const pinFiles = import.meta.glob<Pin[]>('/content/pins/*.json', { eager: true, import: 'default' });
const sectionsFile = import.meta.glob<Section[]>('/content/sections.json', { eager: true, import: 'default' });
const sourcesFile = import.meta.glob<Source[]>('/content/sources.json', { eager: true, import: 'default' });

export const structures: readonly Structure[] = Object.values(structureFiles).flat();
export const models: readonly Model3D[] = Object.values(modelFiles);
export const pins: readonly Pin[] = Object.values(pinFiles).flat();
export const sections: readonly Section[] = (Object.values(sectionsFile)[0] ?? [])
  .slice()
  .sort((a, b) => a.order - b.order);
export const sources: readonly Source[] = Object.values(sourcesFile)[0] ?? [];

const structureMap = new Map(structures.map((s) => [s.id, s]));
const modelMap = new Map(models.map((m) => [m.id, m]));

export function getStructure(id: string): Structure | undefined {
  return structureMap.get(id);
}

export function getModel(id: string): Model3D | undefined {
  return modelMap.get(id);
}
