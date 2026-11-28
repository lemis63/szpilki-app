// Odczyt content/ z dysku do walidacji (wspólne dla `content:check` i zapisu z /editor).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AssetAccess, ContentInput, RawFile } from '../src/core/content/validate';

export class ContentReadError extends Error {}

export function readJsonFile(root: string, rel: string): RawFile {
  try {
    return { file: rel, data: JSON.parse(readFileSync(join(root, rel), 'utf8')) };
  } catch (err) {
    throw new ContentReadError(`${rel}: niepoprawny JSON — ${(err as Error).message}`);
  }
}

function readDir(root: string, dir: string): RawFile[] {
  const path = join(root, 'content', dir);
  if (!existsSync(path)) return [];
  return readdirSync(path)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => readJsonFile(root, `content/${dir}/${f}`));
}

export function readContentInput(root: string): ContentInput {
  return {
    structures: readDir(root, 'structures'),
    sections: readJsonFile(root, 'content/sections.json'),
    sources: readJsonFile(root, 'content/sources.json'),
    models: readDir(root, 'models'),
    plates: readDir(root, 'plates'),
    pins: readDir(root, 'pins'),
  };
}

export function diskAssets(root: string): AssetAccess {
  return {
    hashOf: (publicPath) => {
      const file = join(root, 'public', publicPath);
      if (!existsSync(file)) return null;
      return `sha256-${createHash('sha256').update(readFileSync(file)).digest('hex')}`;
    },
  };
}
