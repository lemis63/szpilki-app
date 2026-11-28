// Plugin Vite dla ukrytego /editor — działa WYŁĄCZNIE na serwerze deweloperskim (apply: 'serve').
// W buildzie produkcyjnym nie istnieje (zob. CLAUDE.md, „Ukryty /editor”).
//
//   GET  /__editor/pins/<sectionId>  → zawartość content/pins/<sectionId>.json (świeża, z dysku)
//   POST /__editor/save/<sectionId>  → body: Pin[]; zapis po pełnej walidacji treści (jak content:check)
//
// Zapis: posortowane po id, JSON.stringify(…, 2) — czytelne diffy w gicie.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { SLUG_RE } from '../src/core/content/schemas';
import { validateContent } from '../src/core/content/validate';
import { diskAssets, readContentInput } from './content-io';

const MAX_BODY = 5 * 1024 * 1024;

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) reject(new Error('za duże żądanie'));
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function editorPlugin(): Plugin {
  let root = process.cwd();
  return {
    name: 'szpilki-editor',
    apply: 'serve',
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/^\/__editor\/(pins|save)\/([^/?#]+)/);
        if (!match) return next();
        const [, action, sectionId] = match;
        if (!sectionId || !SLUG_RE.test(sectionId)) return send(res, 400, { error: 'niepoprawny dział' });
        const rel = `content/pins/${sectionId}.json`;
        const file = join(root, rel);

        try {
          if (action === 'pins' && req.method === 'GET') {
            return send(res, 200, existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
          }
          if (action === 'save' && req.method === 'POST') {
            const pins = JSON.parse(await readBody(req)) as { id: string }[];
            if (!Array.isArray(pins)) return send(res, 400, { error: 'oczekiwano tablicy szpilek' });
            const sorted = [...pins].sort((a, b) => a.id.localeCompare(b.id));

            // Pełna walidacja: treść z dysku, ale z nowymi szpilkami tego działu.
            const input = readContentInput(root);
            input.pins = [...input.pins.filter((p) => p.file !== rel), { file: rel, data: sorted }];
            const { issues } = validateContent(input, diskAssets(root));
            if (issues.length > 0) return send(res, 422, { error: 'walidacja nie przeszła', issues });

            writeFileSync(file, JSON.stringify(sorted, null, 2) + '\n');
            server.config.logger.info(`[editor] zapisano ${sorted.length} szpilek → ${rel}`);
            return send(res, 200, { saved: sorted.length, file: rel });
          }
          return send(res, 405, { error: 'niedozwolona metoda' });
        } catch (err) {
          return send(res, 500, { error: (err as Error).message });
        }
      });
    },
  };
}
