// Kopiuje dekoder Draco z paczki three do public/draco/ (hostowany lokalnie: działa offline i w Capacitorze).
// Uruchamiane automatycznie przed `dev` i `build` (predev/prebuild). public/draco/ jest poza gitem.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'node_modules/three/examples/jsm/libs/draco/gltf';
const DEST = 'public/draco';
const FILES = ['draco_decoder.wasm', 'draco_wasm_wrapper.js', 'draco_decoder.js'];

mkdirSync(DEST, { recursive: true });
for (const f of FILES) copyFileSync(join(SRC, f), join(DEST, f));
console.log(`✓ Dekoder Draco → ${DEST}/ (${FILES.length} pliki)`);
