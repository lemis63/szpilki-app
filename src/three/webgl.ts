/** Dekoder Draco hostowany lokalnie (public/draco/, kopiowany przez tools/sync-draco.mjs) — nie z CDN. */
export const DRACO_DECODER_PATH = '/draco/';

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
