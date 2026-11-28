/** Klient endpointów dev (tools/editor-plugin.ts). Działa tylko na `npm run dev`. */
import type { Pin } from '@/core/content/schemas';

export interface SaveIssue {
  file: string;
  path: string;
  message: string;
}

export async function loadPins(sectionId: string): Promise<Pin[]> {
  const res = await fetch(`/__editor/pins/${sectionId}`);
  if (!res.ok) throw new Error(`Odczyt szpilek: HTTP ${res.status}`);
  return (await res.json()) as Pin[];
}

export async function savePins(
  sectionId: string,
  pins: readonly Pin[],
): Promise<{ ok: true; saved: number } | { ok: false; error: string; issues: SaveIssue[] }> {
  const res = await fetch(`/__editor/save/${sectionId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pins),
  });
  const body = (await res.json()) as { saved?: number; error?: string; issues?: SaveIssue[] };
  if (res.ok) return { ok: true, saved: body.saved ?? pins.length };
  return { ok: false, error: body.error ?? `HTTP ${res.status}`, issues: body.issues ?? [] };
}
